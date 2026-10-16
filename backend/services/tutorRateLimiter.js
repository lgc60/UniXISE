// =========================================================================
// RATE LIMITER PER IL TUTOR AI — basato su RICHIESTE *E* TOKEN STIMATI
// =========================================================================
// Il piano gratuito Groq che hai (verificato dalla dashboard, modello
// openai/gpt-oss-20b) espone questi limiti CONDIVISI da tutta la tua
// applicazione, non per singolo utente:
//
//   Richieste/minuto : 30
//   Richieste/giorno  : 1.000
//   Token/minuto      : 8.000   <-- il vincolo reale, molto più stringente
//   Token/giorno      : 200.000
//
// Limitare solo il NUMERO di richieste (come nella prima versione di
// questo file) non basta: con prompt di sistema + storico + completion,
// un singolo scambio può pesare 800-2000 token. Con 8.000 token/minuto
// condivisi, il collo di bottiglia reale sono i token, non le richieste.
// Questo modulo quindi stima i token di OGNI richiesta PRIMA di
// inoltrarla a Groq, e la blocca se farebbe sforare il budget.
//
// Se cambi modello (es. passi a un piano con limiti diversi), aggiorna i
// valori di default qui sotto o le variabili d'ambiente corrispondenti —
// controllali sempre dalla dashboard Groq (console.groq.com -> Limits),
// perché possono cambiare.
// =========================================================================

// ---- CONFIGURAZIONE (override da .env), con margine di sicurezza ~20% ---

const GLOBAL_MAX_REQUESTS_PER_MIN = Number(process.env.TUTOR_GLOBAL_MAX_REQUESTS_PER_MIN || 20);
const GLOBAL_MAX_TOKENS_PER_MIN = Number(process.env.TUTOR_GLOBAL_MAX_TOKENS_PER_MIN || 6000);

const GLOBAL_MAX_REQUESTS_PER_DAY = Number(process.env.TUTOR_GLOBAL_MAX_REQUESTS_PER_DAY || 800);
const GLOBAL_MAX_TOKENS_PER_DAY = Number(process.env.TUTOR_GLOBAL_MAX_TOKENS_PER_DAY || 160000);

const PER_USER_MAX_REQUESTS = Number(process.env.TUTOR_PER_USER_MAX_REQUESTS || 15);
const PER_USER_WINDOW_MS = Number(process.env.TUTOR_PER_USER_WINDOW_MS || 10 * 60 * 1000); // 10 minuti

// Cap giornaliero PER UTENTE: dato che il budget globale è di soli ~130
// scambi/giorno per TUTTA l'app (160.000 token/giorno diviso ~1200 token
// a scambio), questo limite non serve a proteggere Groq — ci pensa già il
// budget globale — ma a evitare che pochi utenti "pesanti" si mangino da
// soli la maggior parte del pool condiviso, lasciando gli altri a secco.
// Con uso normale (2-3 esercizi al giorno) non scatta mai. Per
// disattivarlo, imposta un numero molto alto (es. 9999).
const PER_USER_MAX_REQUESTS_PER_DAY = Number(process.env.TUTOR_PER_USER_MAX_REQUESTS_PER_DAY || 20);

// Cap "duro" per SESSIONE (un esercizio in modalità ESERCITAZIONE, o
// un'intera esercitazione in modalità REVISIONE): oltre questo numero di
// messaggi inviati dall'utente, il tutor si rifiuta di continuare quella
// conversazione. Conta solo i messaggi dell'utente, non le risposte.
const MAX_MESSAGGI_UTENTE_PER_SESSIONE = Number(process.env.TUTOR_MAX_MESSAGGI_UTENTE_PER_SESSIONE || 5);

// Limite "storico" più permissivo, usato solo come guardia extra contro
// payload anomali (non dovrebbe mai essere quello che blocca per primo,
// dato che MAX_MESSAGGI_UTENTE_PER_SESSIONE è più stringente)
const MAX_MESSAGGI_PER_ESERCIZIO = Number(process.env.TUTOR_MAX_MESSAGGI_PER_ESERCIZIO || 16);

const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

// ---- STATO IN MEMORIA -----------------------------------------------------
// In-memory: va bene per un singolo processo Node. Se in futuro scali su
// più istanze, sostituisci con Redis (vedi nota in fondo al file) —
// l'interfaccia pubblica può restare identica.

// NOTA (fix problema #6): le mappe per-utente NON contengono più semplici
// timestamp numerici, ma riferimenti diretti agli stessi oggetti `entry`
// inseriti in `globalEntries`. Così il refund può rimuovere ESATTAMENTE
// la entry della richiesta fallita tramite indexOf() sull'oggetto (identità
// di riferimento), invece di assumere "l'ultima registrata" con pop() —
// assunzione che sotto richieste concorrenti dello stesso utente poteva far
// rimuovere per errore l'entry di un'altra richiesta ancora in corso.

/** @type {Map<number, {ts:number, tokens:number}[]>} idUtente -> entry condivise con globalEntries (finestra breve) */
const perUserRequests = new Map();

/** @type {Map<number, {ts:number, tokens:number}[]>} idUtente -> entry condivise con globalEntries (finestra 24h) */
const perUserDailyRequests = new Map();

/** @type {Array<{ts: number, tokens: number}>} tutte le richieste, tutti gli utenti */
let globalEntries = [];

// Pulizia periodica (teniamo al massimo 24h di storico, ci basta per TPD/RPD)
setInterval(() => {
    const now = Date.now();

    globalEntries = globalEntries.filter(e => now - e.ts < DAY_MS);

    for (const [idUtente, entries] of perUserRequests.entries()) {
        const filtered = entries.filter(e => now - e.ts < PER_USER_WINDOW_MS);
        if (filtered.length === 0) {
            perUserRequests.delete(idUtente);
        } else {
            perUserRequests.set(idUtente, filtered);
        }
    }

    for (const [idUtente, entries] of perUserDailyRequests.entries()) {
        const filtered = entries.filter(e => now - e.ts < DAY_MS);
        if (filtered.length === 0) {
            perUserDailyRequests.delete(idUtente);
        } else {
            perUserDailyRequests.set(idUtente, filtered);
        }
    }
}, 60 * 1000).unref();

/**
 * Stima grezza dei token di un testo (~4 caratteri per token). Non è
 * precisa al 100% ma è più che sufficiente per restare in sicurezza sotto
 * i limiti: meglio sovrastimare leggermente che sottostimare.
 * @param {string} text
 */
function estimateTokens(text) {
    if (!text) return 0;
    return Math.ceil(text.length / 4);
}

/**
 * Verifica se una richiesta al tutor, che si stima peserà
 * `estimatedTokens` token totali (prompt + completion), è permessa.
 * Se sì, la registra immediatamente (consumo ottimistico) e ritorna un
 * riferimento da usare poi con `commitActualTokens` o `refund`.
 *
 * @param {number} idUtente
 * @param {number} estimatedTokens
 * @returns {{ allowed: true, entry: object } | { allowed: false, reason: string, retryAfterMs: number }}
 */
function checkAndConsume(idUtente, estimatedTokens) {
    const now = Date.now();

    const dayEntries = globalEntries.filter(e => now - e.ts < DAY_MS);
    const minuteEntries = dayEntries.filter(e => now - e.ts < MINUTE_MS);

    const tokensLastDay = dayEntries.reduce((sum, e) => sum + e.tokens, 0);
    const tokensLastMinute = minuteEntries.reduce((sum, e) => sum + e.tokens, 0);

    // ---- controlli globali, dal più al meno restrittivo in pratica ----
    if (minuteEntries.length >= GLOBAL_MAX_REQUESTS_PER_MIN) {
        return { allowed: false, reason: "GLOBAL_RPM", retryAfterMs: MINUTE_MS - (now - minuteEntries[0].ts) };
    }

    if (tokensLastMinute + estimatedTokens > GLOBAL_MAX_TOKENS_PER_MIN) {
        return { allowed: false, reason: "GLOBAL_TPM", retryAfterMs: MINUTE_MS - (now - minuteEntries[0]?.ts ?? now) };
    }

    if (dayEntries.length >= GLOBAL_MAX_REQUESTS_PER_DAY) {
        return { allowed: false, reason: "GLOBAL_RPD", retryAfterMs: DAY_MS - (now - dayEntries[0].ts) };
    }

    if (tokensLastDay + estimatedTokens > GLOBAL_MAX_TOKENS_PER_DAY) {
        return { allowed: false, reason: "GLOBAL_TPD", retryAfterMs: DAY_MS - (now - dayEntries[0]?.ts ?? now) };
    }

    // ---- controllo per utente (finestra breve, anti-spam) ----
    const userEntries = (perUserRequests.get(idUtente) || [])
        .filter(e => now - e.ts < PER_USER_WINDOW_MS);

    if (userEntries.length >= PER_USER_MAX_REQUESTS) {
        return {
            allowed: false,
            reason: "USER_LIMIT",
            retryAfterMs: Math.max(0, PER_USER_WINDOW_MS - (now - userEntries[0].ts))
        };
    }

    // ---- controllo per utente (finestra 24h, equità sul budget condiviso) ----
    const userDailyEntries = (perUserDailyRequests.get(idUtente) || [])
        .filter(e => now - e.ts < DAY_MS);

    if (userDailyEntries.length >= PER_USER_MAX_REQUESTS_PER_DAY) {
        return {
            allowed: false,
            reason: "USER_DAILY_LIMIT",
            retryAfterMs: Math.max(0, DAY_MS - (now - userDailyEntries[0].ts))
        };
    }

    // ---- consumo ottimistico ----
    // Un solo oggetto `entry` condiviso in tutte e tre le strutture: è la
    // chiave del fix. Il refund() lo rimuove ovunque per identità, non per
    // posizione, quindi resta corretto anche con richieste concorrenti.
    const entry = { ts: now, tokens: estimatedTokens };
    globalEntries.push(entry);

    userEntries.push(entry);
    perUserRequests.set(idUtente, userEntries);

    userDailyEntries.push(entry);
    perUserDailyRequests.set(idUtente, userDailyEntries);

    return { allowed: true, entry };
}

/**
 * Da chiamare dopo una risposta Groq riuscita: corregge la stima di
 * token con il valore reale (Groq lo restituisce in `usage.total_tokens`),
 * così i contatori TPM/TPD restano accurati nel tempo invece di
 * accumulare l'errore della stima.
 * @param {object} entry - il riferimento restituito da checkAndConsume
 * @param {number} actualTokens
 */
function commitActualTokens(entry, actualTokens) {
    if (entry && Number.isFinite(actualTokens) && actualTokens > 0) {
        entry.tokens = actualTokens;
    }
}

/**
 * Da chiamare quando la richiesta fallisce DOPO aver consumato la quota
 * (es. errore Groq, 5xx, timeout): annulla il consumo per non penalizzare
 * l'utente per un errore che non è colpa sua.
 * @param {number} idUtente
 * @param {object} [entry] - il riferimento restituito da checkAndConsume
 */
function refund(idUtente, entry) {
    if (!entry) return;

    // Rimozione per identità di riferimento (indexOf su oggetto), MAI per
    // posizione: con richieste concorrenti dello stesso utente, "l'ultima
    // registrata" non è affidabilmente quella che sta fallendo ora.
    let idx = globalEntries.indexOf(entry);
    if (idx !== -1) globalEntries.splice(idx, 1);

    const userEntries = perUserRequests.get(idUtente);
    if (userEntries) {
        idx = userEntries.indexOf(entry);
        if (idx !== -1) userEntries.splice(idx, 1);
    }

    const userDailyEntries = perUserDailyRequests.get(idUtente);
    if (userDailyEntries) {
        idx = userDailyEntries.indexOf(entry);
        if (idx !== -1) userDailyEntries.splice(idx, 1);
    }
}

module.exports = {
    checkAndConsume,
    commitActualTokens,
    refund,
    estimateTokens,
    MAX_MESSAGGI_PER_ESERCIZIO,
    MAX_MESSAGGI_UTENTE_PER_SESSIONE
};

// ---------------------------------------------------------------------
// NOTA PER LO SCALING FUTURO (Redis)
// ---------------------------------------------------------------------
// Con più istanze del server, sostituisci `globalEntries` (e le mappe
// per-utente) con una struttura Redis condivisa (es. sorted set con
// ZADD/ZREMRANGEBYSCORE per la sliding window, punteggio = timestamp,
// membro = id univoco della entry). L'interfaccia pubblica
// (checkAndConsume/commitActualTokens/refund) può restare identica: è
// per questo che ogni consumo è già modellato come una "entry" con
// identità propria, invece che come semplici contatori o timestamp nudi.
// Finché resta una sola istanza (deploy iniziale), questo problema non è
// prioritario.
// ---------------------------------------------------------------------

const express = require("express");
const router = express.Router();
const db = require("../../conn/db");

const { requireAuth, unipiGuard, getIdMateriaDaEsercizio } = require("../middleware/authorization");



const { chatCompletion } = require("../../services/groqClient");
const {
    checkAndConsume,
    commitActualTokens,
    refund,
    estimateTokens,
    MAX_MESSAGGI_PER_ESERCIZIO,
    MAX_MESSAGGI_UTENTE_PER_SESSIONE
} = require("../../services/tutorRateLimiter");

// =========================================================================
// UTILITY
// =========================================================================

/**
 * Rimuove tag HTML grezzi dal testo degli esercizi (spesso contengono
 * markup MathJax/HTML pesante) per non sprecare token inutilmente quando
 * lo passiamo al modello.
 */
function pulisciTesto(html) {
    if (!html) return "";
    return html
        .replace(/<[^>]*>/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

/**
 * Tronca la history dei messaggi lato server: anche se il client dovesse
 * mandare un array enorme, non lo inoltriamo per intero a Groq.
 */
function troncaMessaggi(messages, maxMessaggi) {
    if (!Array.isArray(messages)) return [];

    // teniamo solo coppie user/assistant valide, scartando ruoli non ammessi
    const puliti = messages
        .filter(m => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
        .map(m => ({
            role: m.role,
            content: m.content.slice(0, 2000) // hard cap per singolo messaggio
        }));

    return puliti.slice(-maxMessaggi);
}

/**
 * Stima i token totali di un array di messaggi { role, content }.
 */
function stimaTokenMessaggi(messages) {
    return messages.reduce((sum, m) => sum + estimateTokens(m.content) + 4, 0);
}

// NOTA (fix #2): il conteggio dei messaggi per sessione NON si basa più
// sulla lunghezza dell'array `messages` ricevuto dal client (facilmente
// alterabile) — vedi `leggiProgresso`/`registraInterazione` più sotto,
// che leggono/scrivono il conteggio reale sul DB.

/**
 * Risposta 429 uniforme per i vari motivi di rate limit.
 */
function rispondiRateLimit(res, esito) {
    const secondi = Math.ceil(esito.retryAfterMs / 1000);

    const messaggi = {
        GLOBAL_RPM: "Il tutor AI è momentaneamente molto richiesto. Riprova tra circa un minuto.",
        GLOBAL_TPM: "Il tutor AI è momentaneamente molto richiesto. Riprova tra circa un minuto.",
        GLOBAL_RPD: "Il tutor AI ha raggiunto il limite giornaliero di utilizzo gratuito. Riprova domani.",
        GLOBAL_TPD: "Il tutor AI ha raggiunto il limite giornaliero di utilizzo gratuito. Riprova domani.",
        USER_LIMIT: "Hai raggiunto il numero massimo di richieste al tutor per questo periodo. Riprova tra poco.",
        USER_DAILY_LIMIT: "Hai raggiunto il numero massimo di richieste al tutor per oggi. Riprova domani."
    };

    return res.status(429).json({
        errore: messaggi[esito.reason] || "Troppe richieste, riprova più tardi.",
        retryAfterSeconds: secondi
    });
}

// =========================================================================
// PROGRESSO SERVER-SIDE (fix problemi #1 e #2)
// =========================================================================
// Prima, la fase "hint"/"soluzione" e il conteggio messaggi arrivavano dal
// client (rispettivamente `fase` nel body e la lunghezza dell'array
// `messages`), quindi un client modificato poteva bypassare la
// progressione hint -> hint -> hint -> soluzione e il limite di messaggi
// per sessione.
//
// Ora il server tiene traccia autonomamente, per utente+esercitazione
// +esercizio, di quanti hint sono stati dati e quanti messaggi sono stati
// consumati, in una tabella MySQL (persistente anche a più repliche,
// perché letta/scritta dal DB condiviso ad ogni richiesta — a differenza
// del rate limiter in memoria, qui la sorgente di verità non è il
// processo Node).
//
// Migrazione richiesta (vedi anche fondo file):
//
//   CREATE TABLE IF NOT EXISTS tutor_progresso (
//       id_utente INT NOT NULL,
//       id_esercitazione INT NOT NULL,
//       id_esercizio INT NOT NULL, -- per la modalità revisione si usa 0 come sentinella (non esiste un esercizio singolo)
//       hint_count INT NOT NULL DEFAULT 0,
//       messaggi_count INT NOT NULL DEFAULT 0,
//       fase_soluzione_raggiunta TINYINT(1) NOT NULL DEFAULT 0,
//       updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
//       PRIMARY KEY (id_utente, id_esercitazione, id_esercizio)
//   );
//
const SOGLIA_HINT_PRIMA_DELLA_SOLUZIONE = 3;
const ID_ESERCIZIO_SENTINEL_REVISIONE = 0;

/**
 * Legge il progresso corrente (hint dati, messaggi consumati) per la
 * combinazione utente + esercitazione + esercizio. Se non esiste ancora
 * una riga, il progresso è "zero" (nessuna richiesta fatta finora).
 */
async function leggiProgresso(idUtente, idEsercitazione, idEsercizio) {
    const [righe] = await db.execute(
        `SELECT hint_count, messaggi_count, fase_soluzione_raggiunta
         FROM tutor_progresso
         WHERE id_utente = ? AND id_esercitazione = ? AND id_esercizio = ?`,
        [idUtente, idEsercitazione, idEsercizio]
    );

    if (righe.length === 0) {
        return { hintCount: 0, messaggiCount: 0, faseSoluzioneRaggiunta: false };
    }

    return {
        hintCount: righe[0].hint_count,
        messaggiCount: righe[0].messaggi_count,
        faseSoluzioneRaggiunta: !!righe[0].fase_soluzione_raggiunta
    };
}

/**
 * Registra una nuova interazione riuscita col tutor: incrementa il
 * contatore messaggi e, se la fase era "hint", incrementa anche il
 * contatore hint. Va chiamata SOLO dopo una risposta Groq andata a buon
 * fine, per non penalizzare l'utente in caso di errore.
 */
async function registraInterazione(idUtente, idEsercitazione, idEsercizio, { incrementaHint, faseSoluzione }) {
    await db.execute(
        `
        INSERT INTO tutor_progresso
            (id_utente, id_esercitazione, id_esercizio, hint_count, messaggi_count, fase_soluzione_raggiunta)
        VALUES (?, ?, ?, ?, 1, ?)
        ON DUPLICATE KEY UPDATE
            hint_count = hint_count + VALUES(hint_count),
            messaggi_count = messaggi_count + 1,
            fase_soluzione_raggiunta = fase_soluzione_raggiunta OR VALUES(fase_soluzione_raggiunta)
        `,
        [idUtente, idEsercitazione, idEsercizio, incrementaHint ? 1 : 0, faseSoluzione ? 1 : 0]
    );
}

const NOMI_TIPO_DOMANDA = {
    1: "esercizio di codice",
    2: "domanda a risposta singola (scelta multipla, una sola corretta)",
    3: "domanda a risposta multipla (più opzioni corrette)",
    4: "domanda a risposta aperta",
    5: "esercizio di completamento testo",
    7: "esercizio a selezione (select/dropdown)"
};

// =========================================================================
// MIDDLEWARE: richiede utente autenticato (coerente col resto dell'app)
// =========================================================================
router.use((req, res, next) => {
    if (!req.session?.user?.id) {
        return res.status(401).json({ errore: "Non autenticato." });
    }
    next();
});

// NOTA: il rate limiting NON è più un middleware generico. Deve conoscere
// il contenuto del prompt per stimarne i token (il vincolo reale di Groq
// è token/minuto, non solo richieste/minuto — vedi tutorRateLimiter.js),
// quindi viene eseguito dentro ogni singola route, subito prima della
// chiamata a Groq.

// =========================================================================
// MODALITÀ 1: ESERCITAZIONE — tutor con hint progressivi
// =========================================================================
//
// Body atteso:
// {
//   idEsercitazione: number,
//   idEsercizio: number,
//   messages: [{ role: "user"|"assistant", content: string }, ...],
//   fase: "hint" | "soluzione"   // decisa dal client in base al conteggio hint
// }
//
router.post("/esercitazione", requireAuth(), unipiGuard(req => getIdMateriaDaEsercizio(req.body.idEsercizio)), async (req, res) => {

    const idUtente = req.session.user.id;

    try {
        // NOTA (fix #1): `fase` non viene più letta/fidata dal body del
        // client. Il client può ancora mandarla (retro-compatibilità con
        // frontend non aggiornati), ma viene ignorata ai fini della logica:
        // è il server a decidere la fase in base al conteggio hint reale.
        //
        // NOTA (fix #3): il client può ora inviare `rispostaCorrente`, cioè
        // il contenuto che lo studente sta scrivendo nel workspace in
        // questo momento (testo o codice), così il tutor ne è
        // automaticamente a conoscenza senza che lo studente debba
        // incollarlo manualmente in chat.
        const { idEsercitazione, idEsercizio, messages, rispostaCorrente } = req.body;

        if (!idEsercitazione || !idEsercizio) {
            return res.status(400).json({ errore: "Parametri mancanti." });
        }

        // ---- verifica ownership + che l'esercitazione sia di tipo
        // ESERCITAZIONE (il tutor con hint NON è previsto per gli esami) ----
        const [righe] = await db.execute(
            `
            SELECT
                esercizi.id,
                esercizi.titolo,
                esercizi.testo,
                esercizi.id_tipo_domanda,
                esercizi.lang,
                esercitazioni.tipo AS tipo_esercitazione,
                esercitazioni.consegnata
            FROM esercizi
            INNER JOIN esercizi_esercitazioni
                ON esercizi.id = esercizi_esercitazioni.id_esercizio
            INNER JOIN esercitazioni
                ON esercizi_esercitazioni.id_esercitazione = esercitazioni.id
            WHERE esercizi.id = ?
              AND esercitazioni.id = ?
              AND esercitazioni.id_utente = ?
            `,
            [idEsercizio, idEsercitazione, idUtente]
        );

        if (righe.length === 0) {
            return res.status(404).json({ errore: "Esercizio non trovato." });
        }

        const esercizio = righe[0];

        if (esercizio.tipo_esercitazione === "ESAME") {
            return res.status(403).json({ errore: "Il tutor AI non è disponibile durante le simulazioni d'esame." });
        }

        if (esercizio.consegnata) {
            return res.status(403).json({ errore: "Esercitazione già consegnata: usa la modalità revisione." });
        }

        // ---- fix #1 e #2: fase e conteggio messaggi determinati dal
        // server, leggendo il progresso reale salvato sul DB per questo
        // utente+esercitazione+esercizio, non dal client ----
        const progresso = await leggiProgresso(idUtente, idEsercitazione, idEsercizio);

        if (progresso.messaggiCount >= MAX_MESSAGGI_UTENTE_PER_SESSIONE) {
            return res.status(429).json({
                errore: `Hai raggiunto il limite di ${MAX_MESSAGGI_UTENTE_PER_SESSIONE} messaggi con il tutor per questo esercizio.`
            });
        }

        const fase = progresso.hintCount >= SOGLIA_HINT_PRIMA_DELLA_SOLUZIONE ? "soluzione" : "hint";

        // ---- se è un esercizio a scelta, recuperiamo anche le opzioni
        // (senza indicare quale sia corretta: il tutor non deve svelarlo
        // finché non siamo in fase "soluzione") ----
        let opzioniTesto = "";

        if ([2, 3, 5, 7].includes(esercizio.id_tipo_domanda)) {
            const [opzioni] = await db.execute(
                `SELECT id, testo_opzione, corretta FROM opzioni_risposta WHERE id_esercizio = ?`,
                [idEsercizio]
            );

            if (fase === "soluzione") {
                opzioniTesto = opzioni
                    .map(o => `- "${pulisciTesto(o.testo_opzione)}"${o.corretta ? " [CORRETTA]" : ""}`)
                    .join("\n");
            } else {
                opzioniTesto = opzioni
                    .map(o => `- "${pulisciTesto(o.testo_opzione)}"`)
                    .join("\n");
            }
        }

        const history = troncaMessaggi(messages, MAX_MESSAGGI_PER_ESERCIZIO);

        // ---- fix #3: includiamo la risposta corrente dello studente nel
        // contesto, se inviata dal client (troncata per non sprecare
        // token con codice/testo enorme) ----
        const MAX_CARATTERI_RISPOSTA_CORRENTE = 2000;
        const rispostaCorrenteTesto = typeof rispostaCorrente === "string" && rispostaCorrente.trim()
            ? rispostaCorrente.slice(0, MAX_CARATTERI_RISPOSTA_CORRENTE)
            : "";

        // ---- costruzione system prompt in base alla fase ----
        const contestoEsercizio = `
Tipo di esercizio: ${NOMI_TIPO_DOMANDA[esercizio.id_tipo_domanda] || "sconosciuto"}
${esercizio.lang ? `Linguaggio: ${esercizio.lang}` : ""}
Titolo: ${pulisciTesto(esercizio.titolo)}
Testo dell'esercizio: ${pulisciTesto(esercizio.testo)}
${opzioniTesto ? `Opzioni di risposta:\n${opzioniTesto}` : ""}
${rispostaCorrenteTesto ? `\nRisposta/codice che lo studente sta attualmente scrivendo nel workspace (potrebbe essere incompleta):\n${rispostaCorrenteTesto}` : "\n(Lo studente non ha ancora scritto nulla nel workspace, oppure non è stato possibile recuperarlo.)"}
        `.trim();

        let systemPrompt;

        if (fase === "hint") {
            systemPrompt = `
Sei un tutor didattico che aiuta uno studente universitario a risolvere un esercizio, SENZA MAI fornire la soluzione completa in questa fase.

Regole ferree:
- Dai UN SOLO piccolo suggerimento alla volta, mirato a far notare allo studente cosa gli sfugge, non l'intera strategia risolutiva.
- RISPOSTA BREVE: Scrivi al MASSIMO 3-4 frasi brevi. Sii sintetico e vai subito al punto senza preamboli per evitare che la risposta venga troncata (puoi usare max 350 tokens)!!
- Non scrivere mai codice completo o funzionante; al massimo un frammento minimo o pseudocodice parziale se strettamente necessario a chiarire un concetto.
- Non rivelare quale sia l'opzione corretta nelle domande a scelta.
- Fai al massimo una breve domanda di chiarimento se il messaggio dello studente è ambiguo.
- Tono incoraggiante, sintetico (massimo 4-5 frasi), in italiano.
- Se lo studente chiede esplicitamente e insistentemente la soluzione, rispondi comunque solo con un altro suggerimento e ricorda che la soluzione arriverà dopo altri tentativi.
- Se il messaggio dello studente non è pertinente all'esercizio, riportalo gentilmente in tema.

Tieni di conto dei tipi seguenti nelle strutture (salvo diversa comunicazione nel contesto dell'esercizio):
- albero binario T: oggetto {val: qualsiasi_tipo, sx?: T|undefined|null, dx?: T|undefined|null}.
- albero k-ario T: oggetto {val: qualsiasi_tipo, figli?: T[]}.
- Grafo: oggetto { nodo1: [ ... ], nodo2: [ ... ], ... } dove ogni nodo ha come valore l'array dei nodi verso i quali c'è un arco (questa relazione è duplice nei grafi non orientati).
- Matrice: array di array, ad esempio la 3x3 è [ [a, b, c], [d, e, f], [g, h, i] ].
- Liste concatenate: head = { val: qualsiasi_tipo, next:head|undefined|null }.

CONTESTO dell'esercizio:
${contestoEsercizio}
            `.trim();
        } else {
            systemPrompt = `
Sei un tutor didattico. Lo studente ha esaurito i tentativi assistiti: ora DEVI fornire la soluzione completa e corretta dell'esercizio, spiegata passo passo in modo chiaro e didattico, in italiano.

Regole ferree:
- Sii essenziale e diretto: spiega il passaggio chiave senza dilungarti in preamboli filosofici.
- Mantieni la spiegazione compatta (massimo 150-200 parole) per rientrare nei limiti di spazio della risposta (hai in tutto il messaggio 800 tokens)!!

Se è un esercizio di codice, fornisci codice funzionante e commentato. Se è una domanda a scelta, indica chiaramente l'opzione corretta e spiega il perché delle altre opzioni scartate. Spiega anche il ragionamento generale, non solo il risultato.

Tieni di conto dei tipi seguenti nelle strutture (salvo diversa comunicazione nel contesto dell'esercizio):
- albero binario T: oggetto {val: qualsiasi_tipo, sx?: T|undefined|null, dx?: T|undefined|null}.
- albero k-ario T: oggetto {val: qualsiasi_tipo, figli?: T[]}.
- Grafo: oggetto { nodo1: [ ... ], nodo2: [ ... ], ... } dove ogni nodo ha come valore l'array dei nodi verso i quali c'è un arco (questa relazione è duplice nei grafi non orientati).
- Matrice: array di array, ad esempio la 3x3 è [ [a, b, c], [d, e, f], [g, h, i] ].
- Liste concatenate: head = { val: qualsiasi_tipo, next:head|undefined|null }.

CONTESTO dell'esercizio:
${contestoEsercizio}
            `.trim();
        }

        const groqMessages = [
            { role: "system", content: systemPrompt },
            ...history
        ];

        const maxTokensCompletion = fase === "soluzione" ? 800 : 350;

        // ---- rate limiting: stimiamo i token PRIMA di chiamare Groq ----
        const tokenStimati = stimaTokenMessaggi(groqMessages) + maxTokensCompletion;
        const esito = checkAndConsume(idUtente, tokenStimati);

        if (!esito.allowed) {
            return rispondiRateLimit(res, esito);
        }

        let risposta;

        try {
            risposta = await chatCompletion(groqMessages, { maxTokens: maxTokensCompletion });
        } catch (groqErr) {
            refund(idUtente, esito.entry);
            throw groqErr;
        }

        // correggiamo la stima con il consumo reale, così i contatori
        // TPM/TPD restano accurati nel tempo
        commitActualTokens(esito.entry, risposta.usage?.total_tokens);

        // ---- fix #1/#2: registriamo il progresso SOLO ora che la
        // risposta è arrivata con successo, così un errore Groq non fa
        // "bruciare" un hint o un messaggio della sessione allo studente ----
        await registraInterazione(idUtente, idEsercitazione, idEsercizio, {
            incrementaHint: fase === "hint",
            faseSoluzione: fase === "soluzione"
        });

        res.json({ reply: risposta.content, fase });

    } catch (err) {
        console.error("[tutor/esercitazione]", err.message);

        if (err.code === "GROQ_RATE_LIMIT") {
            return res.status(503).json({ errore: "Il tutor AI è momentaneamente occupato. Riprova tra poco." });
        }

        res.status(500).json({ errore: "Errore nella comunicazione con il tutor AI." });
    }
});

// =========================================================================
// MODALITÀ 2: REVISIONE — Q&A libera sugli esercizi già consegnati
// =========================================================================
//
// Body atteso:
// {
//   idEsercitazione: number,
//   messages: [{ role: "user"|"assistant", content: string }, ...]
// }
//
router.post("/revisione", requireAuth(), unipiGuard(req => getIdMateriaDaEsercitazione(req.body.idEsercitazione)), async (req, res) => {
    const idUtente = req.session.user.id;

    try {
        const { idEsercitazione, messages } = req.body;

        if (!idEsercitazione) {
            return res.status(400).json({ errore: "Parametri mancanti." });
        }

        // ---- verifica ownership + che sia stata consegnata ----
        const [infoRows] = await db.execute(
            `SELECT id, tipo, consegnata FROM esercitazioni WHERE id = ? AND id_utente = ?`,
            [idEsercitazione, idUtente]
        );

        if (infoRows.length === 0) {
            return res.status(404).json({ errore: "Esercitazione non trovata." });
        }

        if (!infoRows[0].consegnata) {
            return res.status(403).json({ errore: "La revisione è disponibile solo dopo la consegna." });
        }

        // ---- recupero di tutti gli esercizi + risposte + punteggio ----
        const [risultati] = await db.execute(
            `
            SELECT
                esercizi.id,
                esercizi.titolo,
                esercizi.testo,
                esercizi.id_tipo_domanda,
                esercizi_esercitazioni.ordine_esercizio,
                risposte_utente.risposta,
                risposte_utente.punteggio
            FROM esercizi
            INNER JOIN esercizi_esercitazioni
                ON esercizi.id = esercizi_esercitazioni.id_esercizio
            LEFT JOIN risposte_utente
                ON risposte_utente.id_esercizio = esercizi.id
                AND risposte_utente.id_esercitazione = esercizi_esercitazioni.id_esercitazione
                AND risposte_utente.id_utente = ?
            WHERE esercizi_esercitazioni.id_esercitazione = ?
            ORDER BY esercizi_esercitazioni.ordine_esercizio
            `,
            [idUtente, idEsercitazione]
        );

        if (risultati.length === 0) {
            return res.status(404).json({ errore: "Nessun esercizio trovato per questa esercitazione." });
        }

        // ---- risoluzione ID opzione -> testo leggibile ----
        // IMPORTANTE: per gli esercizi a scelta (tipo 2/3/5/7) il campo
        // `risposta` in risposte_utente NON contiene il testo scelto dallo
        // studente, contiene l'ID della riga in opzioni_risposta (es.
        // risposta = "2192" è un ID, non un valore/coefficiente). Se lo
        // passiamo così com'è al modello, il tutor ragiona su un numero
        // interno del database scambiandolo per la risposta data — è
        // esattamente il bug osservato. Va risolto in testo PRIMA di
        // costruire il prompt.
        const idEsercizi = risultati.map(r => r.id);
        const placeholders = idEsercizi.map(() => "?").join(",");

        const [opzioniRows] = idEsercizi.length > 0
            ? await db.execute(
                `SELECT id, id_esercizio, testo_opzione, corretta FROM opzioni_risposta WHERE id_esercizio IN (${placeholders})`,
                idEsercizi
            )
            : [[]];

        /** @type {Map<number, Map<string, string>>} id_esercizio -> (id_opzione come stringa -> testo) */
        const opzioniPerEsercizio = new Map();
        /** @type {Map<number, string[]>} id_esercizio -> testi delle opzioni corrette */
        const correttePerEsercizio = new Map();

        for (const op of opzioniRows) {
            if (!opzioniPerEsercizio.has(op.id_esercizio)) {
                opzioniPerEsercizio.set(op.id_esercizio, new Map());
            }
            opzioniPerEsercizio.get(op.id_esercizio).set(String(op.id), pulisciTesto(op.testo_opzione));

            if (op.corretta) {
                if (!correttePerEsercizio.has(op.id_esercizio)) {
                    correttePerEsercizio.set(op.id_esercizio, []);
                }
                correttePerEsercizio.get(op.id_esercizio).push(pulisciTesto(op.testo_opzione));
            }
        }

        const TIPI_A_SCELTA = [2, 3, 5, 7];

        /**
         * Risolve un valore (o array di valori) salvato in risposte_utente
         * nel suo testo leggibile, se l'esercizio è a scelta. Per gli
         * esercizi a testo libero (codice, risposta aperta) il valore è
         * già testo vero e proprio, quindi lo lasciamo invariato.
         */
        function risolviValore(idEsercizio, tipoDomanda, valore) {
            if (!TIPI_A_SCELTA.includes(tipoDomanda)) {
                return String(valore);
            }

            const mappa = opzioniPerEsercizio.get(idEsercizio);

            const risolviSingolo = (v) => {
                const testo = mappa?.get(String(v));
                // se non troviamo una corrispondenza (dati incoerenti/vecchi),
                // mostriamo comunque qualcosa invece di un ID nudo e crudo
                return testo !== undefined ? testo : `[opzione non trovata: ${v}]`;
            };

            return Array.isArray(valore)
                ? valore.map(risolviSingolo).join(", ")
                : risolviSingolo(valore);
        }

        // Limite di sicurezza sui token: tronchiamo il testo di ogni
        // esercizio e, se l'esercitazione è enorme, limitiamo il numero di
        // esercizi passati in contesto (caso raro ma va previsto). Con un
        // budget globale di soli 8.000 token/minuto, una revisione con
        // troppi esercizi da sola potrebbe quasi saturarlo: teniamoci
        // stretti.
        const MAX_ESERCIZI_IN_CONTESTO = 20;
        const MAX_CARATTERI_TESTO = 350;

        const eserciziDaMostrare = risultati.slice(0, MAX_ESERCIZI_IN_CONTESTO);

        const eserciziTesto = eserciziDaMostrare.map(ex => {
            let rispostaLeggibile = "(nessuna risposta salvata)";

            if (ex.risposta) {
                try {
                    const parsed = JSON.parse(ex.risposta);
                    rispostaLeggibile = risolviValore(ex.id, ex.id_tipo_domanda, parsed);
                } catch {
                    rispostaLeggibile = risolviValore(ex.id, ex.id_tipo_domanda, ex.risposta);
                }
            }

            const corrette = correttePerEsercizio.get(ex.id);
            const rigaCorretta = corrette && corrette.length > 0
                ? `\nRisposta/e corretta/e: ${corrette.join(", ")}`
                : "";

            return `
Esercizio ${ex.ordine_esercizio} (${NOMI_TIPO_DOMANDA[ex.id_tipo_domanda] || "?"})
Titolo: ${pulisciTesto(ex.titolo)}
Testo: ${pulisciTesto(ex.testo).slice(0, MAX_CARATTERI_TESTO)}
Risposta data dallo studente: ${rispostaLeggibile}${rigaCorretta}
Punteggio ottenuto: ${ex.punteggio ?? "non valutabile"}
            `.trim();
        }).join("\n\n---\n\n");

        const notaTroncamento = risultati.length > MAX_ESERCIZI_IN_CONTESTO
            ? `\n\n(Nota: l'esercitazione contiene ${risultati.length} esercizi, ne sono stati inclusi solo i primi ${MAX_ESERCIZI_IN_CONTESTO} per limiti tecnici.)`
            : "";

        // ---- fix #2: conteggio messaggi server-side anche in modalità
        // revisione, invece di fidarsi della lunghezza di `messages`
        // inviata dal client. Usiamo id_esercizio = 0 come sentinella
        // perché qui il progresso riguarda l'intera esercitazione, non un
        // singolo esercizio ----
        const progressoRevisione = await leggiProgresso(idUtente, idEsercitazione, ID_ESERCIZIO_SENTINEL_REVISIONE);

        if (progressoRevisione.messaggiCount >= MAX_MESSAGGI_UTENTE_PER_SESSIONE) {
            return res.status(429).json({
                errore: `Hai raggiunto il limite di ${MAX_MESSAGGI_UTENTE_PER_SESSIONE} messaggi con il tutor per questa revisione.`
            });
        }

        const systemPrompt = `
Stai aiutando uno studente universitario a rivedere un'esercitazione già corretta e consegnata. Rispondi alle sue domande basandoti SOLO sugli esercizi elencati sotto (testo, risposta data, punteggio). Se la domanda non riguarda questi esercizi, rispondi che puoi aiutare solo sulla revisione di questa esercitazione. Sii chiaro, sintetico e in italiano.

Esercizi dell'esercitazione:

${eserciziTesto}${notaTroncamento}
        `.trim();

        const history = troncaMessaggi(messages, 10);

        const groqMessages = [
            { role: "system", content: systemPrompt },
            ...history
        ];

        const maxTokensCompletion = 600;

        // ---- rate limiting: stimiamo i token PRIMA di chiamare Groq ----
        const tokenStimati = stimaTokenMessaggi(groqMessages) + maxTokensCompletion;
        const esito = checkAndConsume(idUtente, tokenStimati);

        if (!esito.allowed) {
            return rispondiRateLimit(res, esito);
        }

        let risposta;

        try {
            risposta = await chatCompletion(groqMessages, { maxTokens: maxTokensCompletion });
        } catch (groqErr) {
            refund(idUtente, esito.entry);
            throw groqErr;
        }

        commitActualTokens(esito.entry, risposta.usage?.total_tokens);

        // ---- fix #2: registriamo il messaggio consumato solo dopo il
        // successo, con la stessa sentinella usata sopra per leggerlo ----
        await registraInterazione(idUtente, idEsercitazione, ID_ESERCIZIO_SENTINEL_REVISIONE, {
            incrementaHint: false,
            faseSoluzione: false
        });

        res.json({ reply: risposta.content });

    } catch (err) {
        console.error("[tutor/revisione]", err.message);

        if (err.code === "GROQ_RATE_LIMIT") {
            return res.status(503).json({ errore: "Il tutor AI è momentaneamente occupato. Riprova tra poco." });
        }

        res.status(500).json({ errore: "Errore nella comunicazione con il tutor AI." });
    }
});

module.exports = router;

// =========================================================================
// MONTAGGIO IN server.js — aggiungi queste righe nella sezione #region WORKSPACE
// =========================================================================
//
// const tutor_router = require('./routes/corsi_workspace/tutor');
// app.use("/api/tutor", tutor_router);
//
// Variabili d'ambiente richieste (.env):
//   GROQ_API_KEY=...
//   GROQ_MODEL=openai/gpt-oss-20b                    (facoltativa, default)
//   GROQ_MAX_TOKENS=500                              (facoltativa)
//   GROQ_TEMPERATURE=0.4                             (facoltativa)
//   GROQ_REASONING_EFFORT=low                        (facoltativa)
//   TUTOR_PER_USER_MAX_REQUESTS=15                   (facoltativa)
//   TUTOR_PER_USER_WINDOW_MS=600000                  (facoltativa, 10 min)
//   TUTOR_PER_USER_MAX_REQUESTS_PER_DAY=20           (facoltativa)
//   TUTOR_MAX_MESSAGGI_UTENTE_PER_SESSIONE=5         (facoltativa)
//   TUTOR_GLOBAL_MAX_REQUESTS_PER_MIN=20             (facoltativa)
//   TUTOR_GLOBAL_MAX_TOKENS_PER_MIN=6000             (facoltativa)
//   TUTOR_GLOBAL_MAX_REQUESTS_PER_DAY=800            (facoltativa)
//   TUTOR_GLOBAL_MAX_TOKENS_PER_DAY=160000           (facoltativa)
//   TUTOR_MAX_MESSAGGI_PER_ESERCIZIO=16              (facoltativa)
//
// I valori GLOBAL_* sono tarati con un margine ~20% sotto i limiti reali
// del piano Groq di Giulio per openai/gpt-oss-20b (30 RPM / 1K RPD /
// 8K TPM / 200K TPD, verificati dalla dashboard). Se cambi modello o piano,
// aggiornali.
//
// MIGRAZIONE DB RICHIESTA (fix problemi #1 e #2):
//
//   CREATE TABLE IF NOT EXISTS tutor_progresso (
//       id_utente INT NOT NULL,
//       id_esercitazione INT NOT NULL,
//       id_esercizio INT NOT NULL, -- 0 = sentinella per la modalità revisione
//       hint_count INT NOT NULL DEFAULT 0,
//       messaggi_count INT NOT NULL DEFAULT 0,
//       fase_soluzione_raggiunta TINYINT(1) NOT NULL DEFAULT 0,
//       updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
//       PRIMARY KEY (id_utente, id_esercitazione, id_esercizio)
//   );
//
// MODIFICA FRONTEND RICHIESTA (fix problema #3):
//   Il body inviato a POST /api/tutor/esercitazione può ora includere
//   anche `rispostaCorrente` (stringa: testo libero o codice che lo
//   studente sta scrivendo nel workspace in questo momento). Vedi
//   AITutorPanel.jsx per il punto di integrazione lato React.
// =========================================================================
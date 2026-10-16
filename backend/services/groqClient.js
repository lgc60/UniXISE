// =========================================================================
// GROQ CLIENT
// =========================================================================
// Wrapper minimale sopra l'endpoint OpenAI-compatible di Groq.
// Isolato in un unico file: se in futuro cambi provider (o aggiungi un
// fallback), tocchi solo questo modulo.
//
// Richiede Node >= 18 (fetch globale). Se il tuo ambiente di deploy usa
// una versione precedente, installa "node-fetch" e sostituisci la riga
// "await fetch(...)" con l'import corrispondente.
// =========================================================================

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";

// IMPORTANTE: il modello disponibile dipende dal TUO piano/account Groq,
// non è detto sia lo stesso per tutti (verificato: llama-3.1-8b-instant e
// llama-3.3-70b-versatile NON sono disponibili sul piano di Giulio, vedi
// GET /v1/models). openai/gpt-oss-20b è la scelta più equilibrata tra i
// modelli effettivamente autorizzati: supporta "reasoning" strutturato,
// utile per un tutor, e ha limiti (RPM/TPM/RPD/TPD) più larghi degli altri
// modelli disponibili tranne il fratello 120b (che condivide lo stesso TPM
// quindi non conviene). Controlla i tuoi limiti aggiornati su
// console.groq.com -> Limits prima di cambiare modello.
const DEFAULT_MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-20b";

const DEFAULT_MAX_TOKENS = Number(process.env.GROQ_MAX_TOKENS || 500);
const DEFAULT_TEMPERATURE = Number(process.env.GROQ_TEMPERATURE || 0.4);

// I modelli "gpt-oss" e "qwen" di Groq supportano il ragionamento interno
// (chain-of-thought) prima della risposta vera e propria. Se lasciato
// libero può consumare centinaia di token "pensando" prima di rispondere,
// mangiandosi budget prezioso sui nostri già stretti limiti TPM/TPD.
// "low" tiene il ragionamento minimo: per un tutor didattico va benissimo,
// non stiamo facendo dimostrazioni matematiche complesse.
const REASONING_EFFORT = process.env.GROQ_REASONING_EFFORT || "low";
const MODELLI_CON_REASONING = /^(openai\/gpt-oss|qwen\/)/i;

if (!process.env.GROQ_API_KEY) {
    console.warn(
        "⚠️  GROQ_API_KEY non impostata: le route del tutor AI falliranno. " +
        "Impostala nel file .env."
    );
}

/**
 * Esegue una chiamata di chat completion a Groq.
 *
 * @param {Array<{role: "system"|"user"|"assistant", content: string}>} messages
 * @param {Object} [options]
 * @param {number} [options.maxTokens]
 * @param {number} [options.temperature]
 * @param {number} [options.timeoutMs]
 * @returns {Promise<{ content: string, usage: { prompt_tokens: number, completion_tokens: number, total_tokens: number } | null }>}
 */
async function chatCompletion(messages, options = {}) {
    const {
        maxTokens = DEFAULT_MAX_TOKENS,
        temperature = DEFAULT_TEMPERATURE,
        timeoutMs = 20000
    } = options;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    const body = {
        model: DEFAULT_MODEL,
        messages,
        max_tokens: maxTokens,
        temperature
    };

    if (MODELLI_CON_REASONING.test(DEFAULT_MODEL)) {
        body.reasoning_effort = REASONING_EFFORT;
    }

    let response;

    try {
        response = await fetch(GROQ_API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${process.env.GROQ_API_KEY}`
            },
            body: JSON.stringify(body),
            signal: controller.signal
        });
    } catch (err) {
        if (err.name === "AbortError") {
            const timeoutErr = new Error("Timeout nella chiamata a Groq.");
            timeoutErr.code = "GROQ_TIMEOUT";
            throw timeoutErr;
        }
        throw err;
    } finally {
        clearTimeout(timeout);
    }

    if (response.status === 429) {
        const err = new Error("Rate limit Groq superato.");
        err.code = "GROQ_RATE_LIMIT";
        err.retryAfter = response.headers.get("retry-after");
        throw err;
    }

    if (!response.ok) {
        const bodyText = await response.text().catch(() => "");
        const err = new Error(
            `Errore Groq (status ${response.status}): ${bodyText}`
        );
        err.code = "GROQ_ERROR";
        throw err;
    }

    const data = await response.json();

    const testo = data?.choices?.[0]?.message?.content;

    if (!testo) {
        const err = new Error("Risposta Groq priva di contenuto.");
        err.code = "GROQ_EMPTY_RESPONSE";
        throw err;
    }

    return {
        content: testo.trim(),
        usage: data.usage || null
    };
}

module.exports = { chatCompletion };

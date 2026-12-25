import React, { useState, useRef, useEffect } from 'react';
import MathText from './MathText.jsx';
import { marked } from "marked";


// Configura marked per NON fare l'escape dei caratteri speciali del LaTeX
marked.setOptions({
    gfm: true,
    breaks: true
});

// =========================================================================
// PROTEZIONE DEL LATEX DA MARKDOWN
// =========================================================================
// Il problema: LaTeX usa caratteri che Markdown interpreta a modo suo
// (| per le tabelle, _ per il corsivo, ** per il grassetto...). Se si fa
// girare `marked` PRIMA che la matematica sia isolata, un'espressione
// come \begin{cases}...\end{cases} con delle "|" dentro viene letta da
// Markdown come una tabella, e i pedici con "_" diventano corsivi.
// Risultato: il pasticcio con tabelle fantasma che si è visto nello
// screenshot — non era un bug di rendering, era Markdown che interpretava
// il LaTeX come se fosse markup suo.
//
// La soluzione: prima di dare il testo a `marked`, estraiamo ogni blocco
// di matematica ($$...$$ e $...$) e lo sostituiamo con un segnaposto
// innocuo (solo lettere e numeri, niente caratteri speciali). Così
// Markdown non ha nulla da fraintendere. Dopo il parsing Markdown,
// rimettiamo il LaTeX originale al posto dei segnaposto, e infine
// passiamo il risultato a MathText, che a quel punto trova le formule
// intatte.
function estraiBlocchiMatematici(text) {
    const blocchi = [];

    // $$...$$ prima (blocco), poi $...$ (inline) — l'ordine conta,
    // altrimenti il regex di $...$ "mangerebbe" pezzi di $$...$$
    const conSegnaposto = text.replace(/\$\$[\s\S]+?\$\$|\$[^$\n]+?\$/g, (match) => {
        const id = blocchi.length;
        blocchi.push(match);
        return `@@MATHBLOCK${id}@@`;
    });

    return { conSegnaposto, blocchi };
}

function reinseriscoBlocchiMatematici(html, blocchi) {
    return html.replace(/@@MATHBLOCK(\d+)@@/g, (_, idx) => blocchi[Number(idx)] || "");
}

// Funzione di utilità per pulire il testo prima del rendering
const formatMessage = (content) => {
    if (!content) return "";

    // Normalizza i delimitatori alternativi del LaTeX in $ / $$, PRIMA di
    // isolare i blocchi (altrimenti \[ \] non verrebbero riconosciuti)
    const cleanContent = content
        .replace(/\\\[/g, "$$$$")
        .replace(/\\\]/g, "$$$$")
        .replace(/\\\(/g, "$")
        .replace(/\\\)/g, "$");

    // 1) isoliamo la matematica prima che Markdown possa fraintenderla
    const { conSegnaposto, blocchi } = estraiBlocchiMatematici(cleanContent);

    // 2) ora Markdown vede solo testo "pulito": può interpretare
    //    liberamente #, *, |, _ ecc. senza toccare LaTeX
    const html = marked.parse(conSegnaposto);

    // 3) rimettiamo il LaTeX originale al posto dei segnaposto
    return reinseriscoBlocchiMatematici(html, blocchi);
};

/**
 * Pannello laterale del tutor AI.
 *
 * Uso consigliato dal componente padre:
 *   <AITutorPanel
 *      key={mode === "esercitazione" ? activeExercise.id : "revisione"}
 *      mode="esercitazione" | "revisione"
 *      idEsercitazione={idEsercitazione}
 *      idEsercizio={activeExercise?.id}   // solo per mode="esercitazione"
 *      open={tutorOpen}
 *      onClose={() => setTutorOpen(false)}
 *      getRispostaCorrente={() => rispostaWorkspace}  // fix problema #3, vedi sotto
 *   />
 *
 * FIX PROBLEMA #3 — `getRispostaCorrente`:
 *   Il tutor, durante l'esercitazione, non vedeva automaticamente cosa lo
 *   studente stava scrivendo nel workspace (doveva incollarlo a mano in
 *   chat). Il componente padre può ora passare una funzione
 *   `getRispostaCorrente` che, invocata al momento dell'invio del
 *   messaggio, restituisce il contenuto ATTUALE della risposta/codice
 *   dello studente per l'esercizio attivo (es. il valore dell'editor).
 *   Va letta al momento dell'invio (non con una prop statica) per
 *   catturare l'ultimo contenuto digitato, senza forzare un re-render del
 *   pannello ad ogni tasto premuto. Se non viene passata, il tutor
 *   semplicemente non riceve la risposta corrente (comportamento
 *   invariato rispetto a prima).
 *
 * IMPORTANTE — due meccanismi distinti, non confonderli:
 *
 * 1) Il `key` sull'id esercizio serve a FAR RIPARTIRE DA ZERO la
 *    conversazione quando si cambia esercizio: React smonta il vecchio
 *    componente e ne monta uno nuovo, azzerando chat e contatore hint.
 *    Questo è voluto: ogni esercizio ha la sua conversazione indipendente.
 *
 * 2) La prop `open` NON deve mai controllare se il componente viene
 *    montato o no (niente `{tutorOpen && <AITutorPanel/>}` nel padre!).
 *    Il componente va tenuto SEMPRE montato mentre l'esercizio è attivo;
 *    "aprire/chiudere" il pannello è solo un effetto visivo (il CSS lo
 *    sposta fuori schermo). Se lo smonti alla chiusura, perdi tutta la
 *    conversazione e il conteggio degli hint ogni volta che l'utente
 *    chiude la finestra — è il bug che stavi osservando.
 */
export default function AITutorPanel({ mode, idEsercitazione, idEsercizio, open, onClose, getRispostaCorrente }) {
    const [messages, setMessages] = useState([]); // { role: "user"|"assistant", content }
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const [errore, setErrore] = useState("");
    const [hintCount, setHintCount] = useState(0);
    const [faseSoluzioneRaggiunta, setFaseSoluzioneRaggiunta] = useState(false);

    const scrollRef = useRef(null);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages, loading]);

    const SOGLIA_HINT_PRIMA_DELLA_SOLUZIONE = 3;
    const MAX_MESSAGGI_UTENTE_PER_SESSIONE = 5;

    // NOTA (fix #1/#2): questi contatori lato client servono SOLO per la UI
    // (badge "Suggerimento X di Y", disabilitare l'input in anticipo per
    // dare un feedback immediato). Non sono più la fonte di verità: il
    // server ricalcola sempre autonomamente fase e limite messaggi dal DB,
    // quindi anche se questi valori locali venissero disallineati o
    // manomessi, il comportamento reale del tutor resta corretto.
    const messaggiUtenteInviati = messages.filter(m => m.role === "user").length;
    const limiteSessioneRaggiunto = messaggiUtenteInviati >= MAX_MESSAGGI_UTENTE_PER_SESSIONE;

    async function inviaMessaggio(testoUtente) {
        if (!testoUtente.trim() || loading || limiteSessioneRaggiunto) return;

        setErrore("");

        const nuoviMessaggi = [...messages, { role: "user", content: testoUtente.trim() }];
        setMessages(nuoviMessaggi);
        setInput("");
        setLoading(true);

        try {
            let endpoint;
            let body;

            if (mode === "esercitazione") {
                // NOTA: `fase` non è più autoritativa (il server la
                // ricalcola sempre da sé, fix #1) — la manteniamo solo
                // come suggerimento per l'eventuale logging/debug locale.
                const fase = hintCount >= SOGLIA_HINT_PRIMA_DELLA_SOLUZIONE ? "soluzione" : "hint";

                // Fix problema #3: se il padre ha passato una funzione per
                // recuperare la risposta corrente dello studente nel
                // workspace, la leggiamo ORA (al momento dell'invio) e la
                // includiamo nella richiesta, così il tutor la riceve
                // automaticamente senza che lo studente debba incollarla.
                let rispostaCorrente;
                if (typeof getRispostaCorrente === "function") {
                    try {
                        rispostaCorrente = getRispostaCorrente();
                    } catch (e) {
                        console.error("Errore nel recupero della risposta corrente:", e);
                    }
                }

                endpoint = "/api/tutor/esercitazione";
                body = {
                    idEsercitazione,
                    idEsercizio,
                    messages: nuoviMessaggi,
                    fase,
                    ...(typeof rispostaCorrente === "string" ? { rispostaCorrente } : {})
                };
            } else {
                endpoint = "/api/tutor/revisione";
                body = {
                    idEsercitazione,
                    messages: nuoviMessaggi
                };
            }

            const res = await fetch(endpoint, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body)
            });

            const data = await res.json();

            if (!res.ok) {
                if (res.status === 429) {
                    setErrore(
                        data.retryAfterSeconds
                            ? `Troppe richieste: riprova tra circa ${data.retryAfterSeconds}s.`
                            : (data.errore || "Troppe richieste, riprova più tardi.")
                    );
                } else {
                    setErrore(data.errore || "Errore nella comunicazione con il tutor.");
                }
                setLoading(false);
                return;
            }

            setMessages(prev => [...prev, { role: "assistant", content: data.reply }]);

            if (mode === "esercitazione") {
                if (data.fase === "hint") {
                    setHintCount(c => c + 1);
                } else if (data.fase === "soluzione") {
                    setFaseSoluzioneRaggiunta(true);
                }
            }

        } catch (err) {
            console.error(err);
            setErrore("Errore di rete nel contattare il tutor.");
        } finally {
            setLoading(false);
        }
    }

    function handleSubmit(e) {
        e.preventDefault();
        inviaMessaggio(input);
    }

    return (
        <div
            className={`ai-tutor-panel ${open ? "" : "ai-tutor-panel-closed"}`}
            aria-hidden={!open}
        >
            <div className="ai-tutor-header">
                <div className="ai-tutor-title">
                    <span className="material-symbols-outlined">smart_toy</span>
                    <span>Tutor AI</span>
                </div>
                <button className="ai-tutor-close-btn" onClick={onClose} title="Chiudi">
                    <span className="material-symbols-outlined">close</span>
                </button>
            </div>

            {mode === "esercitazione" && (
                <div className="ai-tutor-subheader">
                    {faseSoluzioneRaggiunta ? (
                        <span>Soluzione fornita per questo esercizio.</span>
                    ) : (
                        <span>Suggerimento {Math.min(hintCount + 1, SOGLIA_HINT_PRIMA_DELLA_SOLUZIONE + 1)} di {SOGLIA_HINT_PRIMA_DELLA_SOLUZIONE + 1}</span>
                    )}
                </div>
            )}
            <div className="ai-tutor-messages" ref={scrollRef}>
                {messages.length === 0 && (
                    <div className="ai-tutor-empty-state">
                        {mode === "esercitazione"
                            ? "Chiedi un suggerimento se sei bloccato: il tutor ti guiderà un passo alla volta, senza darti subito la soluzione."
                            : "Fai domande su questa esercitazione già corretta: testi, risposte date, punteggi."}
                    </div>
                )}

                {messages.map((m, i) => (
                    <div key={i} className={`ai-tutor-msg ai-tutor-msg-${m.role}`}>
                        <MathText html={formatMessage(m.content)} />
                    </div>
                ))}

                {loading && (
                    <div className="ai-tutor-msg ai-tutor-msg-assistant ai-tutor-loading">
                        <span className="ai-tutor-dot" />
                        <span className="ai-tutor-dot" />
                        <span className="ai-tutor-dot" />
                    </div>
                )}
            </div>

            {errore && <div className="ai-tutor-error">{errore}</div>}

            {limiteSessioneRaggiunto && (
                <div className="ai-tutor-error">
                    Hai raggiunto il limite di {MAX_MESSAGGI_UTENTE_PER_SESSIONE} messaggi per questa {mode === "esercitazione" ? "sessione" : "revisione"}.
                </div>
            )}

            {mode === "esercitazione" && !faseSoluzioneRaggiunta && !limiteSessioneRaggiunto && (
                <button
                    type="button"
                    className="ai-tutor-hint-btn"
                    disabled={loading}
                    onClick={() => inviaMessaggio(
                        hintCount === 0
                            ? "Sono bloccato, puoi darmi un primo suggerimento?"
                            : "Ho provato, ma sono ancora bloccato. Puoi darmi un altro suggerimento?"
                    )}
                >
                    <span className="material-symbols-outlined">lightbulb</span>
                    Chiedi un suggerimento
                </button>
            )}

            <form className="ai-tutor-input-row" onSubmit={handleSubmit}>
                <input
                    type="text"
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    placeholder={limiteSessioneRaggiunto ? "Limite messaggi raggiunto" : (mode === "esercitazione" ? "Scrivi una domanda specifica..." : "Chiedi qualcosa su questa esercitazione...")}
                    disabled={loading || limiteSessioneRaggiunto}
                />
                <button type="submit" disabled={loading || !input.trim() || limiteSessioneRaggiunto} title="Invia">
                    <span className="material-symbols-outlined">send</span>
                </button>
            </form>
        </div>
    );
}

import { useEffect, useRef, useState } from "react";

export default function MathText({ html }) {
    const ref = useRef(null);
    const [mathJaxReady, setMathJaxReady] = useState(false);

    // 1. Questo useEffect serve SOLO a caricare lo script di MathJax al boot (gira una volta sola)
    useEffect(() => {
        if (window.MathJax && window.MathJax.typesetPromise) {
            setMathJaxReady(true);
            return;
        }

        if (!window.MathJax) {
            window.MathJax = {
                tex: {
                    inlineMath: [['$', '$'], ['\\(', '\\)'], ['[', ']']],
                    displayMath: [['$$', '$$'], ['\\[', '\\]']],
                    processEscapes: true,
                    processEnvironments: true
                },
                options: {
                    skipHtmlTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code']
                },
                startup: {
                    pageReady: () => {
                        setMathJaxReady(true);
                        return window.MathJax.startup.defaultPageReady();
                    }
                }
            };
        }

        let script = document.getElementById("MathJax-script");
        if (!script) {
            script = document.createElement("script");
            script.id = "MathJax-script";
            script.src = "https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-mml-chtml.js";
            script.async = true;
            document.head.appendChild(script);
        } else {
            const checkReady = setInterval(() => {
                if (window.MathJax && window.MathJax.typesetPromise) {
                    setMathJaxReady(true);
                    clearInterval(checkReady);
                }
            }, 50);
            return () => clearInterval(checkReady);
        }
    }, []);

    // 2. FONDAMENTALE: Nessun array di dipendenze in coda.
    // Questo effetto gira ad OGNI re-render del componente. Se React sovrascrive il DOM
    // a causa del salvataggio, MathJax interviene immediatamente un millisecondo dopo a risistemarlo.
    useEffect(() => {
        if (window.MathJax && window.MathJax.typesetPromise && ref.current) {
            try {
                // Svuota la cache interna di MathJax per questo nodo DOM
                window.MathJax.typesetClear([ref.current]);
                
                // Riesegue il parsing del LaTeX
                window.MathJax.typesetPromise([ref.current])
                    .catch((err) => console.error("Errore MathJax nel re-render:", err));
            } catch (e) {
                console.error("Errore ciclo continuo MathJax:", e);
            }
        }
    }); // <--- Lasciato volutamente vuoto senza svuotare con [], così intercetta i salvataggi

    return (
        <div
            ref={ref}
            className="exercise-description"
            dangerouslySetInnerHTML={{
                __html: html,
            }}
        />
    );
}
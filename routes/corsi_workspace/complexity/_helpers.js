"use strict";
// ═══════════════════════════════════════════════════════════════════════════
// UniXISE | Helper di complessità  v1.1
//
// Questo file viene iniettato (come stringa di codice) all'inizio di ogni
// esecuzione VM per gli esercizi con evaluate_complexity = 1.
//
// Variabili attese nel contesto VM (iniettate dall'executor via sandbox):
//   __foundMethods__  : string[]   – metodi chiamati nel codice studente
//                                    (rilevati AST-based da acorn nell'host)
// ═══════════════════════════════════════════════════════════════════════════

/* ── Classi di complessità supportate ──────────────────────────────────────
   Ogni voce mappa classKey -> f(n) proporzionale al numero di operazioni.
   Il rapporto f(n*scala) / f(n) è il "rapporto atteso" usato nell'analisi.
   ────────────────────────────────────────────────────────────────────────── */
const __CLASSES = {
    "O(1)"      : ()  => 1,
    "O(log n)"  : n   => Math.log2(n),
    "LOGN"      : n   => Math.log2(n),
    "O(n)"      : n   => n,
    "N"         : n   => n,
    "O(n log n)": n   => n * Math.log2(n),
    "NLOGN"     : n   => n * Math.log2(n),
    "O(n^2)"    : n   => n * n,
    "N2"        : n   => n * n,
    // Per grafi sparsi con E = O(V): V+E ≈ 2V → scala linearmente
    "O(V+E)"    : n   => n,
    "V_E"       : n   => n,
};

/* ── Analisi del rapporto di crescita dei conteggi ────────────────────────
   Dato un vettore di conteggi [c0, c1, ..., ck] per dimensioni [n0, n1, ..., nk]
   (con ni = n0 * scala^i), verifica che ogni rapporto consecutivo c_{i}/c_{i-1}
   sia compatibile con la classe di complessità attesa, a meno di una tolleranza.

   Se un algoritmo è davvero, per esempio, O(n), allora il numero di operazioni fatte per input di dimensione n1 diviso quelle fatte per n0 dovrebbe essere circa uguale al rapporto f(n1)/f(n0) = n1/n0.
   ────────────────────────────────────────────────────────────────────────── */
function __checkGrowth(counts, sizes, classKey) {
    const f = __CLASSES[classKey];
    if (!f) throw new Error("Classe di complessità non riconosciuta: " + classKey);

    const TOL = 0.55;   // ±55 % — sufficiente a separare le classi con scala 10×
    let   allPass = true;
    const details = [];

    for (let i = 1; i < counts.length; i++) {
        const c0 = counts[i - 1], c1 = counts[i];
        const n0 = sizes[i - 1],  n1 = sizes[i];

        if (c0 === 0) {
            allPass = false;
            details.push({ pass: false, n: n1,
                note: "zero operazioni registrate al passo precedente" });
            continue;
        }

        const actR = c1 / c0; // rapporto OSSERVATO tra i conteggi reali
        const expR = f(n1) / f(n0); // rapporto ATTESO secondo la classe dichiarata
        const pass = actR >= expR * (1 - TOL) && actR <= expR * (1 + TOL); // tolleranza ±55%

        if (!pass) allPass = false;
        details.push({ pass, n: n1,
            atteso: expR.toFixed(2), osservato: actR.toFixed(2) });
    }

    // Per O(log n): il conteggio deve crescere strettamente (esclude O(1))
    if ((classKey === "LOGN" || classKey === "O(log n)") && allPass) {
        const cresce = counts.every((c, i) => i === 0 || c > counts[i - 1]);
        if (!cresce) {
            allPass = false;
            details.push({ pass: false, n: "?",
                note: "i conteggi non crescono monotonicamente: " +
                      "la funzione potrebbe essere O(1), non O(log n)" });
        }
    }

    return { allPass, details };
}

function __failMsg(classKey, details) {
    const rows = ["Verifica complessità FALLITA (attesa: " + classKey + "):"];
    for (const d of details) {
        if (d.note) {
            rows.push("  ! n=" + d.n + " — " + d.note);
        } else {
            rows.push(
                (d.pass ? "  ✓" : "  ✗") +
                " n=" + d.n +
                " | rapporto operazioni: " + d.osservato +
                "× (atteso ≈ " + d.atteso + "×)"
            );
        }
    }
    return rows.join("\n");
}

/* ── Proxy helper: è un indice numerico? ────────────────────────────────── */
function __isIdx(p) {
    return typeof p === "string" && p !== "" && !isNaN(+p) && +p >= 0;
}

/* ═══════════════════════════════════════════════════════════════════════════
   assertArrayComplexity(fn, classKey, generator [, sizes])

   Verifica empiricamente che fn — che accetta un array come primo argomento —
   abbia la complessità dichiarata da classKey.

   generator(n) → array di input di dimensione n.

   L'array viene avvolto in un Proxy che conta gli accessi in lettura/scrittura
   agli indici numerici; il conteggio cresce proporzionalmente al numero di
   operazioni sull'array che l'algoritmo effettua.

   sizes usa scala 10× per distinguere chiaramente O(log n) da O(n) da O(n²).
   ═══════════════════════════════════════════════════════════════════════════ */
function assertArrayComplexity(fn, classKey, generator,
                                sizes = [100, 1000, 10000, 100000]) {
    const counts = []; // prepara array dove memorizziamo il risultato delle funzioni f(n) sulle sizes

    for (const n of sizes) { // per ogni dimensione nell'array delle sizes, registra il numero di accessi in counts[]
        const arr     = generator(n);
        const counter = { v: 0 }; // counter per gli accessi

        const proxied = new Proxy(arr, { // avvolgo array in un proxy
            // ridefinisco proprietà get e set per contare, in lettura e scrittura, gli accessi agli elementi dell'array (solo accessi a elementi, quindi eseguo if(_isIdx))
            get(t, p) {
                if (__isIdx(p)) counter.v++;
                return t[p];
            },
            set(t, p, val) {
                if (__isIdx(p)) counter.v++;
                t[p] = val;
                return true;
            }
        });

        fn(proxied); // eseguo funzione su array avvolto nel proxy, così che a ogni get e set (lettura e scrittura) sugli elementi, counter.v venga incrementato
        counts.push(counter.v); // aggiungo il numero di accessi rilevato su questa dimensione, a counts[]
    }

    // adesso abbiamo counts = [c0, c1, c2, c3] per sizes = [100, 1000, 10000, 100000]
    // e verifichi che il RAPPORTO tra conteggi consecutivi sia coerente con la classe attesa (tramite checkGrowth)
    const { allPass, details } = __checkGrowth(counts, sizes, classKey);
    if (!allPass) throw new Error(__failMsg(classKey, details));
}

/* ═══════════════════════════════════════════════════════════════════════════
   assertTreeComplexity(fn, classKey, generator [, sizes])

   Come assertArrayComplexity, ma per alberi binari con struttura {val, sx, dx}.

   generator(n) → radice dell'albero con ≈ n nodi.

   Il Proxy intercetta gli accessi alle proprietà val, sx, dx: ogni accesso
   conta come un'operazione elementare sull'albero.
   ═══════════════════════════════════════════════════════════════════════════ */
function assertTreeComplexity(fn, classKey, generator,
                               sizes = [50, 500, 5000, 50000]) {
    const counts = [];

    for (const n of sizes) {
        const root    = generator(n);
        const counter = { v: 0 };

        // per alberi: conta accessi ai campi val/sx/dx, e avvolge ricorsivamente i sottoalberi
        function __wrap(node) {
            if (node === null || node === undefined) return node;
            return new Proxy(node, {
                get(t, p) {
                    if (p === "val" || p === "sx" || p === "dx") counter.v++;
                    if (p === "sx" || p === "dx") return __wrap(t[p]); // il figlio deve ESSERE anch'esso un Proxy!
                    return t[p];
                }
            });
        }

        fn(__wrap(root));
        counts.push(counter.v);
    }

    const { allPass, details } = __checkGrowth(counts, sizes, classKey);
    if (!allPass) throw new Error(__failMsg(classKey, details));
}

/* ═══════════════════════════════════════════════════════════════════════════
   assertGraphComplexity(fn, classKey, generator [, sizes])

   Come assertArrayComplexity, ma per grafi rappresentati come array di
   liste di adiacenza (array di array).

   generator(n) → G con n vertici.

   Il Proxy conta:
     • ogni accesso G[i]               (visita di un vertice)
     • ogni accesso G[i][j]            (attraversamento di un arco)

questo approccio va bene anche per matrici, perché la cella (i, j) di una matrice C è proprio C[i][j]
   ═══════════════════════════════════════════════════════════════════════════ */
function assertGraphComplexity(fn, classKey, generator,
                                sizes = [100, 1000, 10000]) {
    const counts = [];

    for (const n of sizes) {
        const G       = generator(n);
        const counter = { v: 0 };

        const proxied = new Proxy(G, {
            get(t, p) {
                if (__isIdx(p)) {
                    counter.v++;
                    const adj = t[+p];
                    return new Proxy(adj, {
                        get(a, q) {
                            if (__isIdx(q)) counter.v++;
                            return a[q];
                        }
                    });
                }
                return t[p];
            }
        });

        fn(proxied);
        counts.push(counter.v);
    }

    const { allPass, details } = __checkGrowth(counts, sizes, classKey);
    if (!allPass) throw new Error(__failMsg(classKey, details));
}




/* ═══════════════════════════════════════════════════════════════════════════
   assertMatrixComplexity(fn, classKey, generator [, sizes])

   generator(n) → matrice (array di array).
   ═══════════════════════════════════════════════════════════════════════════ */

   function assertMatrixComplexity(fn, classKey, generator, sizes) {
    const counts = [];

    for (const n of sizes) {
        const matrix = generator(n);
        const counter = { v: 0 };


        const matrixProxy = new Proxy(matrix, {
            get(t, p) {
                if (__isIdx(p)) {
                    counter.v++;               // conta anche l'accesso alla riga stessa

                    return new Proxy(t[p], { // avvolgo anche il sotto-array in un proxy
                        get(t, p) {
                            if (__isIdx(p)) counter.v++;
                            return t[p];
                        },
                        set(t, p, val) {
                            if (__isIdx(p)) counter.v++;
                            t[p] = val;
                            return true;              
                        }
                    });
                }
                
                return t[p]
            },
            set(t, p, val) {
                if (__isIdx(p)) counter.v++;
                t[p] = val;                    
                return true;                   
            }
        });

        fn(matrixProxy);
        counts.push(counter.v);
    }

    const { allPass, details } = __checkGrowth(counts, sizes, classKey);
    if (!allPass) throw new Error(__failMsg(classKey, details));
}



/* ═══════════════════════════════════════════════════════════════════════════
   avoidNative__([customForbidden])

   Verifica che il codice dello studente non usi le funzioni native vietate.
   Il controllo è AST-based: l'executor (Node.js) esegue il parsing con acorn
   e inietta il risultato in __foundMethods__ prima di avviare la VM.

   Chiamare SOLO nei test case degli esercizi in cui l'uso di funzioni native
   è esplicitamente vietato (es. ricerca binaria, ordinamento).
   Omettere nei test case degli esercizi che richiedono strutture native
   (es. Map/Set per le tabelle hash → contaAsync).
   ═══════════════════════════════════════════════════════════════════════════ */
function avoidNative__(customForbidden) {
    const DEFAULT = [
        "sort", "indexOf", "lastIndexOf", "includes",
        "find", "findIndex", "findLast", "findLastIndex",
        "some", "every",
        "map", "filter", "reduce", "reduceRight",
        "flat", "flatMap", "fill", "copyWithin",
        "reverse", "splice", "toSorted", "toReversed", "toSpliced",
    ];

    const forbidden  = Array.isArray(customForbidden) ? customForbidden : DEFAULT;
    // __foundMethods__ è iniettato dal sandbox dell'executor (acorn AST walk)
    const found      = (typeof __foundMethods__ !== "undefined") ? __foundMethods__ : [];
    const violations = forbidden.filter(m => found.includes(m));

    if (violations.length > 0) {
        throw new Error(
            "Uso di funzioni native non consentito in questo esercizio: " +
            violations.join(", ") + ".\n" +
            "Implementa l'algoritmo da zero, senza queste funzioni predefinite di JavaScript."
        );
    }
}
// ═══════════════════════════════════════════════════════════════════════════
// Fine degli helper di complessità — il codice dello studente segue qui sotto
// ═══════════════════════════════════════════════════════════════════════════

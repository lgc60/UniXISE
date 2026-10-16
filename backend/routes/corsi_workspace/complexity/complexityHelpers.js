"use strict";

/**
 * complexity/complexityHelpers.js
 *
 * Esporta:
 *   COMPLEXITY_HELPERS_CODE  string   Codice JS iniettato in testa ad ogni VM
 *                                     per esercizi di id_materia = 3.
 *   findMethodCalls(code)    function Restituisce i nomi di tutti i metodi
 *                                     chiamati nel codice sorgente (AST-based).
 *
 * Integrazione in executecode.js  →  vedere il commento "DIFF" in fondo.
 */

const fs   = require("fs");
const path = require("path");

/* ── Helper code (letto da file, nessun problema di escaping) ── */
const COMPLEXITY_HELPERS_CODE = fs.readFileSync(
    path.join(__dirname, "_helpers.js"),
    "utf8"
);

/* ── AST-based method-call finder (usa acorn se disponibile) ── */
let _acorn = null;
try { _acorn = require("acorn"); } catch (_) { /* acorn non installato */ }

/* ── Limiti di sicurezza per il parsing/walk AST ──────────────────────────
   Questa funzione gira nel processo principale (host), FUORI dal sandbox
   con timeout. Un codice sorgente enorme o patologicamente annidato può
   quindi bloccare l'event loop e impattare tutte le altre richieste.
   ────────────────────────────────────────────────────────────────────── */
const MAX_CODE_LENGTH = 20000;   // caratteri; codice studente è tipicamente <1000
const MAX_AST_NODES   = 50000;   // cap sul numero di nodi visitati nel walk

/**
 * Restituisce un array con i nomi di tutti i metodi chiamati nel codice
 * sorgente dello studente, rilevati tramite parsing AST (acorn).
 * Se acorn non è disponibile, o il codice supera i limiti di sicurezza,
 * restituisce [] (avoidNative__ sarà no-op in quel caso).
 *
 * @param  {string}   code  Sorgente JS dello studente
 * @returns {string[]}      Nomi dei metodi (es. ["sort", "indexOf", ...])
 */
function findMethodCalls(code) {
    if (!_acorn) return [];
    if (typeof code !== "string" || code.length > MAX_CODE_LENGTH) {
        return [];   // input troppo grande: non rischiamo di bloccare l'host
    }

    try {
        const ast   = _acorn.parse(code, { ecmaVersion: 2020 }); // parsing del codice studente
        const found = new Set(); // set dei metodi nativi finora trovati

        let visited = 0;
        let aborted = false;

        (function walk(node) {
            if (aborted) return; // se il processo è stato abortito, ritorna
            if (!node || typeof node !== "object") return; // caso base - nodo AST vuoto o metodo non object, ritorna
            if (Array.isArray(node)) { node.forEach(walk); return; } // se il nodo ha più figli, applica la funzione walk su ognuno di essi

            visited++;
            if (visited > MAX_AST_NODES) { // AST troppo grande, ritorna (no-op)
                aborted = true;
                return;
            }

            if (
                node.type === "CallExpression"          &&
                node.callee?.type === "MemberExpression" &&
                node.callee.property
            ) {
                const name =
                    node.callee.property.name ??   // identificatore normale
                    node.callee.property.value;    // stringa calcolata ["sort"]
                if (name) found.add(name);
            }

            for (const key of Object.keys(node)) {
                // Saltiamo le proprietà scalari di ogni nodo AST
                if (key === "type"  || key === "start" ||
                    key === "end"   || key === "raw"   ||
                    key === "value" || key === "name") continue;
                walk(node[key]);
            }
        })(ast);

        if (aborted) return [];   // AST troppo grande: no-op per sicurezza

        return [...found];
    } catch (_) {
        return [];   // codice non parsabile → avoidNative__ sarà no-op
    }
}

module.exports = { COMPLEXITY_HELPERS_CODE, findMethodCalls };

/* ════════════════════════════════════════════════════════════════════════════
   DIFF MINIMO PER executecode.js
   ════════════════════════════════════════════════════════════════════════════

   1) In cima al file, aggiungere:

       const { COMPLEXITY_HELPERS_CODE, findMethodCalls } =
           require("./complexity/complexityHelpers");

   2) Nel router.post("/"), PRIMA del blocco switch, aggiungere:

       // Determina se l'esercizio appartiene al corso di Algoritmi (id_materia=3)
       const [[exInfo]] = await db.execute(
           "SELECT id_materia FROM esercizi WHERE id = ?", [idEsercizio]
       );
       const withComplexity = (exInfo?.id_materia === 3);

   3) Aggiornare il blocco switch per passare withComplexity:

       case "javascript":
           risultati = executeJS(testCases, codice, withComplexity);
           break;
       case "typescript":
           risultati = executeTS(testCases, codice, withComplexity);
           break;

   4) Aggiornare la firma e il corpo di executeJS:

       function executeJS(testCases, codice, withComplexity = false) {
           const risultati    = [];
           const foundMethods = withComplexity ? findMethodCalls(codice) : [];
           const helperCode   = withComplexity ? COMPLEXITY_HELPERS_CODE  : "";
           const vmTimeout    = withComplexity ? 5000 : 1000;

           for (let tc of testCases) {
               try {
                   const vm = new VM({
                       timeout: vmTimeout,
                       sandbox: { assert, __foundMethods__: foundMethods }
                   });
                   let res = vm.run(helperCode + "\n" + codice + "\n" + tc["codice_test"]);
                   risultati.push({ id: tc["id"], titolo: tc["nome_test"], passato: true,  risultato: res });
               } catch (e) {
                   risultati.push({ id: tc["id"], titolo: tc["nome_test"], passato: false, risultato: e.message });
               }
           }
           return risultati;
       }

   5) Stessa modifica per executeTS (stessa firma; il helperCode va anteposto
      al transpile, oppure al codiceJs già transpilato — preferire la seconda
      opzione dato che gli helper sono JS puro):

       function executeTS(testCases, codice, withComplexity = false) {
           // ... checkTypeScript(codice) invariato ...

           const foundMethods = withComplexity ? findMethodCalls(codice) : [];
           const helperCode   = withComplexity ? COMPLEXITY_HELPERS_CODE  : "";
           const vmTimeout    = withComplexity ? 5000 : 1000;

           for (let tc of testCases) {
               try {
                   const vm = new VM({
                       timeout: vmTimeout,
                       sandbox: { assert, __foundMethods__: foundMethods }
                   });
                   const codiceJs  = ts.transpileModule(codice, { ... }).outputText;
                   const testCaseJs = ts.transpileModule(tc["codice_test"], { ... }).outputText;
                   let res = vm.run(helperCode + "\n" + codiceJs + "\n" + testCaseJs);
                   // ...
               } catch (e) { ... }
           }
           return risultati;
       }

   NOTA: withComplexity non cambia il formato della risposta JSON — il client
   esistente è pienamente retrocompatibile. Gli esercizi con id_materia ≠ 3
   continuano a funzionare esattamente come prima.
   ════════════════════════════════════════════════════════════════════════════ */

const express = require("express");
const router  = express.Router();

const db     = require("../../conn/db");
const assert = require("node:assert");
const vm = require("node:vm");
const { VM } = require("vm2");
const ts     = require("typescript");

// ▶ MODIFICA 1 — importa il modulo degli helper di complessità
const { COMPLEXITY_HELPERS_CODE, findMethodCalls } = require("./complexity/complexityHelpers");




/* ESECUZIONE CODICE IN SANDBOX */

router.post("/", async (req, res) => {

    let risultati = [];

    const { codice, idEsercizio, lang, evalComplexity } = req.body;

    const [testCases] = await db.execute(
        `SELECT id, nome_test, codice_test
         FROM test_case
         WHERE id_esercizio = ?`,
        [idEsercizio]
    );

    
    const withComplexity = (evalComplexity == 1) ? true : false;


    // ▶ MODIFICA 3 — passa withComplexity alle funzioni di esecuzione
    switch (lang) {
        case "javascript":
            risultati = executeJS(testCases, codice, withComplexity);
            break;

        case "typescript":
            risultati = executeTS(testCases, codice, withComplexity);
            break;

        default:
            risultati = executeJS(testCases, codice, withComplexity);
            break;
    }

    res.json(risultati);
});




// ▶ MODIFICA 4 — executeJS accetta il terzo parametro withComplexity
function executeJS(testCases, codice, withComplexity = false) {

    const risultati    = [];

    // Questi tre valori cambiano solo per esercizi con id_materia = 3
    const foundMethods = withComplexity ? findMethodCalls(codice)      : [];
    const helperCode   = withComplexity ? COMPLEXITY_HELPERS_CODE      : "";
    const vmTimeout    = withComplexity ? 20000                         : 1000;

    for (let tc of testCases) {
        try {

            let res;

            if(withComplexity){
                // consente utilizzo di Proxy e inietta helper per complessità
                res = vm.runInNewContext(
                helperCode     + "\n" +
                codice         + "\n" +
                tc["codice_test"],
                {
                    assert,
                    __foundMethods__: foundMethods // usato da avoidNative__()
                },
                { 
                    timeout: vmTimeout 
                }
                );
            } else {
                // VM2 isolata senza utilizzo di Proxy
                const vm = new VM({
                timeout: vmTimeout,
                sandbox: {
                    assert
                }
             });

                res = vm.run(
                codice         + "\n" +
                tc["codice_test"]
                );
            }


            risultati.push({
                id:        tc["id"],
                titolo:    tc["nome_test"],
                passato:   true,
                risultato: res
            });

        } catch (e) {
            risultati.push({
                id:        tc["id"],
                titolo:    tc["nome_test"],
                passato:   false,
                risultato: e.message
            });
        }
    }

    return risultati;
}




// ▶ MODIFICA 5 — executeTS accetta il terzo parametro withComplexity
function executeTS(testCases, codice, withComplexity) {

    const foundMethods = withComplexity ? findMethodCalls(codice)      : [];
    const helperCode   = withComplexity ? COMPLEXITY_HELPERS_CODE      : "";
    const vmTimeout    = withComplexity ? 20000                         : 1000;

    // --- type-check invariato ---
    const diagnostics = checkTypeScript(codice);
    const relevantDiagnostics = diagnostics.filter(
        d => d.file && d.file.fileName === "solution.ts"
    );

    if (relevantDiagnostics.length > 0) {
        const errore = relevantDiagnostics
            .map(d => {
                const pos = d.file.getLineAndCharacterOfPosition(d.start);
                return `(on line ${pos.line + 1}, at position ${pos.character + 1}): ${
                    ts.flattenDiagnosticMessageText(d.messageText, "\n")
                }`;
            })
            .join("\n");

        return testCases.map(tc => ({
            id:        tc["id"],
            titolo:    tc["nome_test"],
            passato:   false,
            risultato: errore
        }));
    }

    // --- esecuzione ---
    const risultati    = [];

    // Gli helper sono JS puro: si antepongono al codice già transpilato
    const helperCodeJs = helperCode
        ? ts.transpileModule(helperCode, {
            compilerOptions: { target: ts.ScriptTarget.ES2020 }
        }).outputText
        : "";

    for (let tc of testCases) {
        try {
            const vm = new VM({
                timeout: vmTimeout,
                sandbox: {
                    assert
                }
            });

            const codiceJs = ts.transpileModule(codice, {
                compilerOptions: { target: ts.ScriptTarget.ES2020 }
            }).outputText;

            const testCaseJs = ts.transpileModule(tc["codice_test"], {
                compilerOptions: { target: ts.ScriptTarget.ES2020 }
            }).outputText;

            let res = vm.run(
                helperCodeJs + "\n" +
                codiceJs     + "\n" +
                testCaseJs
            );

            risultati.push({
                id:        tc["id"],
                titolo:    tc["nome_test"],
                passato:   true,
                risultato: res
            });

        } catch (e) {
            risultati.push({
                id:        tc["id"],
                titolo:    tc["nome_test"],
                passato:   false,
                risultato: e.message
            });
        }
    }

    return risultati;
}




function checkTypeScript(codice) {

    const fileName   = "solution.ts";
    const sourceFile = ts.createSourceFile(
        fileName, codice, ts.ScriptTarget.ES2020, true
    );
    const compilerHost = ts.createCompilerHost({ target: ts.ScriptTarget.ES2020 });
    const originalGetSourceFile = compilerHost.getSourceFile;

    compilerHost.getSourceFile = (name, languageVersion) => {
        if (name === fileName) return sourceFile;
        return originalGetSourceFile(name, languageVersion);
    };

    const program = ts.createProgram(
        [fileName],
        { target: ts.ScriptTarget.ES2020 },
        compilerHost
    );

    return ts.getPreEmitDiagnostics(program);
}




module.exports = { router, executeJS, executeTS };

const express = require("express");
const router = express.Router();

const db = require("../../conn/db");
const ts = require("typescript");

const { COMPLEXITY_HELPERS_CODE, findMethodCalls } = require("./complexity/complexityHelpers");
const { executeInProcess } = require("./sandbox/processExecutor");

const { requireAuth, unipiGuard, getIdMateriaDaEsercizio } = require("../middleware/authorization");

const rateLimit = require("express-rate-limit");

const executeLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        error: "Troppe esecuzioni. Riprova tra poco."
    }
});


/* ESECUZIONE CODICE IN SANDBOX */

const MAX_CODICE_LENGTH = 20000;   // caratteri; oltre questa soglia si rifiuta subito

router.post("/", requireAuth(), executeLimiter, unipiGuard(req => getIdMateriaDaEsercizio(req.body.idEsercizio)), async (req, res) => {

    try {

        let risultati = [];

        const { codice, idEsercizio, lang, evalComplexity } = req.body;

        if (typeof codice !== "string" || codice.length === 0) {
            return res.status(400).json({
                error: "Codice mancante o non valido."
            });
        }

        if (codice.length > MAX_CODICE_LENGTH) {
            return res.status(400).json({
                error: `Codice troppo lungo (max ${MAX_CODICE_LENGTH} caratteri).`
            });
        }

        const [testCases] = await db.execute(
            `SELECT id, nome_test, codice_test
             FROM test_case
             WHERE id_esercizio = ?`,
            [idEsercizio]
        );

        const withComplexity = evalComplexity == 1;

        switch (lang) {

            case "javascript":
                risultati = await executeJS(testCases, codice, withComplexity);
                break;

            case "typescript":
                risultati = await executeTS(testCases, codice, withComplexity);
                break;

            default:
                risultati = await executeJS(testCases, codice, withComplexity);
                break;
        }

        res.json(risultati);

    } catch (e) {

        console.error("Errore esecuzione codice:", e);

        res.status(500).json({
            error: "Errore durante l'esecuzione del codice."
        });
    }
});


/* JAVASCRIPT */

async function executeJS(testCases, codice, withComplexity = false) {

    const foundMethods = withComplexity ? findMethodCalls(codice) : [];
    const helperCode = withComplexity ? COMPLEXITY_HELPERS_CODE : "";

    const result = await executeInProcess({
        codice,
        testCases,
        helperCode,
        foundMethods,
        withComplexity
    });

    return result.risultati;
}


/* TYPESCRIPT */

async function executeTS(testCases, codice, withComplexity = false) {

    const diagnostics = checkTypeScript(codice);

    const relevantDiagnostics = diagnostics.filter(
        d => d.file && d.file.fileName === "solution.ts"
    );

    if (relevantDiagnostics.length > 0) {

        const errore = relevantDiagnostics
            .map(d => {
                const pos = d.file.getLineAndCharacterOfPosition(d.start);

                return `(on line ${pos.line + 1}, at position ${pos.character + 1}): ${ts.flattenDiagnosticMessageText(d.messageText, "\n")}`;
            })
            .join("\n");

        return testCases.map(tc => ({
            id: tc.id,
            titolo: tc.nome_test,
            passato: false,
            risultato: errore
        }));
    }


    const codiceJs = ts.transpileModule(
        codice,
        {
            compilerOptions: {
                target: ts.ScriptTarget.ES2020
            }
        }
    ).outputText;


    const testCasesJs = testCases.map(tc => ({
        id: tc.id,
        nome_test: tc.nome_test,
        codice_test: ts.transpileModule(
            tc.codice_test,
            {
                compilerOptions: {
                    target: ts.ScriptTarget.ES2020
                }
            }
        ).outputText
    }));


    // sul codice transpilato: acorn non riconosce la sintassi TypeScript
    const foundMethods = withComplexity ? findMethodCalls(codiceJs) : [];

    const helperCode = withComplexity
        ? ts.transpileModule(
            COMPLEXITY_HELPERS_CODE,
            {
                compilerOptions: {
                    target: ts.ScriptTarget.ES2020
                }
            }
        ).outputText
        : "";


    const result = await executeInProcess({
        codice: codiceJs,
        testCases: testCasesJs,
        helperCode,
        foundMethods,
        withComplexity
    });


    return result.risultati;
}


/* TYPESCRIPT TYPE CHECK */

function checkTypeScript(codice) {

    const fileName = "solution.ts";

    const sourceFile = ts.createSourceFile(
        fileName,
        codice,
        ts.ScriptTarget.ES2020,
        true
    );

    const compilerHost = ts.createCompilerHost({
        target: ts.ScriptTarget.ES2020
    });

    const originalGetSourceFile = compilerHost.getSourceFile;

    compilerHost.getSourceFile = (name, languageVersion) => {

        if (name === fileName) {
            return sourceFile;
        }

        return originalGetSourceFile(name, languageVersion);
    };

    const program = ts.createProgram(
        [fileName],
        {
            target: ts.ScriptTarget.ES2020
        },
        compilerHost
    );

    return ts.getPreEmitDiagnostics(program);
}


module.exports = { router, executeJS, executeTS };
const express = require("express");
const router = express.Router();

const db = require("../../conn/db");

const assert = require('node:assert');
const { VM } = require("vm2"); // sandbox per esecuzione codice

const ts = require("typescript"); // importazione typescript per esecuzione codice





/* ESECUZIONE CODICE IN SANDBOX */

router.post("/", async (req, res) => {

    let risultati = []    

    const {
        codice,
        idEsercizio,
        lang
    } = req.body;

    const [testCases] =
    await db.execute(
        `
        SELECT
            id,
            nome_test,
            codice_test,
            visibile
        FROM test_case
        WHERE id_esercizio = ?
        `,
        [idEsercizio]
    );

    console.log(lang)
    
    // se il linguaggio è js, esegue normalmente l'esecuzione in VM
    // se il linguaggio è ts, deve prima passare dal transpiler e poi eseguire normalmente in VM
    switch (lang) {
        case "javascript":
            risultati = executeJS(testCases, codice)
            break;

        case "typescript":
            risultati = executeTS(testCases, codice)
            break;
    
        default:
            executeJS(testCases, codice)
            break;
    }




    // invio al client l'array dei risultati
    res.json(risultati)
    

});


function executeJS(testCases, codice){
    
    const risultati = []

    for(let tc of testCases){

        try {
            
            /* esecuzione codice e test cases in VM */
            const vm = new VM({
            timeout: 1000,
            sandbox: {
                assert
            }
        });

        let res = vm.run(
            codice + 
            '\n' +
            tc["codice_test"]
        )

        // aggiungo il risultato dell'esecuzione all'array
        risultati.push(
            {
                id: tc["id"],
                titolo: tc["nome_test"],
                passato: true,
                risultato: res
            }
        )

        } catch (e) { // se si verifica un errore il risultato di "passato" sarà false e aggiungo all'array il risultato col messaggio di errore
            risultati.push(
                {
                    id: tc["id"],
                    titolo: tc["nome_test"],
                    passato: false,
                    risultato: e.message
                }
            )
        }
    }

    return risultati
}


function executeTS(testCases, codice){

       
    const risultati = []

    for(let tc of testCases){

        try {
            
            /* esecuzione codice e test cases in VM */
            const vm = new VM({
            timeout: 1000,
            sandbox: {
                assert
            }
        });

        // transpiler del codice TS
    const codiceJs =
    ts.transpileModule(
        codice,
        {
            compilerOptions: { target: ts.ScriptTarget.ES2020 }
        }
    ).outputText;

    const testCaseJs = ts.transpileModule(
        tc["codice_test"],
        {
            compilerOptions: { target: ts.ScriptTarget.ES2020 }
        }
    ).outputText;

        let res = vm.run(
            codiceJs + 
            '\n' +
            testCaseJs
        )

        // aggiungo il risultato dell'esecuzione all'array
        risultati.push(
            {
                id: tc["id"],
                titolo: tc["nome_test"],
                passato: true,
                risultato: res
            }
        )

        } catch (e) { // se si verifica un errore il risultato di "passato" sarà false e aggiungo all'array il risultato col messaggio di errore
            risultati.push(
                {
                    id: tc["id"],
                    titolo: tc["nome_test"],
                    passato: false,
                    risultato: e.message
                }
            )
        }
    }

    return risultati
}






module.exports = router;
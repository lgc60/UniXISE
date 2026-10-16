"use strict";

const vm = require("node:vm");
const assert = require("node:assert");


let input = "";

process.stdin.setEncoding("utf8");


process.stdin.on("data", chunk => {
    input += chunk;
});


process.stdin.on("end", () => {

    try {

        const request =
            JSON.parse(input);


        const risultati =
            executeRequest(request);


        process.stdout.write(
            JSON.stringify({
                success: true,
                risultati
            })
        );


    } catch (e) {

        process.stdout.write(
            JSON.stringify({
                success: false,
                error: e && e.message
                    ? e.message
                    : String(e)
            })
        );


        process.exitCode = 1;
    }

});


function executeRequest(request) {

    if (
        !request ||
        typeof request !== "object"
    ) {
        throw new Error(
            "Richiesta sandbox non valida."
        );
    }


    const codice =
        typeof request.code === "string"
            ? request.code
            : "";


    const testCases =
        Array.isArray(request.testCases)
            ? request.testCases
            : [];


    const helperCode =
        typeof request.helperCode === "string"
            ? request.helperCode
            : "";


    const foundMethods =
        Array.isArray(request.foundMethods)
            ? request.foundMethods
            : [];


    const timeout =
        Number.isInteger(request.timeout) &&
        request.timeout > 0
            ? request.timeout
            : 1000;


    const risultati = [];


    for (const tc of testCases) {

        try {

            if (
                !tc ||
                typeof tc !== "object" ||
                typeof tc.codice_test !== "string"
            ) {
                throw new Error(
                    "Test case non valido."
                );
            }


            const context =
                vm.createContext(
                    {
                        assert,
                        __foundMethods__: foundMethods
                    },
                    {
                        name: "UniXISE Sandbox",
                        codeGeneration: {
                            strings: false,
                            wasm: false
                        }
                    }
                );


            const source =
                helperCode +
                "\n" +
                codice +
                "\n" +
                tc.codice_test;


            const script =
                new vm.Script(
                    source,
                    {
                        filename:
                            "unixise-sandbox.js",
                        displayErrors:
                            true
                    }
                );


            const risultato =
                script.runInContext(
                    context,
                    {
                        timeout,
                        displayErrors: true,
                        microtaskMode:
                            "afterEvaluate"
                    }
                );


            risultati.push({
                id: tc.id,
                titolo: tc.nome_test,
                passato: true,
                risultato
            });


        } catch (e) {

            risultati.push({
                id: tc.id,
                titolo: tc.nome_test,
                passato: false,
                risultato:
                    e && e.message
                        ? e.message
                        : String(e)
            });

        }

    }


    return risultati;
}
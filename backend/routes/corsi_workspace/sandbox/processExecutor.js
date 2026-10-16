"use strict";

const {
    spawn
} = require("node:child_process");

const path =
    require("node:path");


const runnerPath =
    path.join(
        __dirname,
        "runner.js"
    );


const NORMAL_TIMEOUT =
    1000;


const COMPLEXITY_TIMEOUT =
    20000;


const NORMAL_HEAP =
    128;


const COMPLEXITY_HEAP =
    256;


const MAX_OUTPUT =
    1024 * 1024;


function executeInProcess({
    codice,
    testCases,
    helperCode = "",
    foundMethods = [],
    withComplexity = false
}) {

    const timeout =
        withComplexity
            ? COMPLEXITY_TIMEOUT
            : NORMAL_TIMEOUT;


    const heapSize =
        withComplexity
            ? COMPLEXITY_HEAP
            : NORMAL_HEAP;


    const payload =
        JSON.stringify({
            code: codice,
            testCases: testCases.map(tc => ({
                id: tc.id,
                nome_test: tc.nome_test,
                codice_test: tc.codice_test
            })),
            helperCode,
            foundMethods,
            timeout
        });


    return new Promise((resolve, reject) => {

        const child =
            spawn(
                process.execPath,
                [
                    "--permission",
                    `--max-old-space-size=${heapSize}`,
                    runnerPath
                ],
                {
                    cwd: path.dirname(runnerPath),

                    env: {
                        NODE_ENV:
                            "sandbox"
                    },

                    stdio: [
                        "pipe",
                        "pipe",
                        "pipe"
                    ],

                    windowsHide:
                        true
                }
            );


        let stdout = "";
        let stderr = "";

        let finished = false;
        let timedOut = false;


        const finish = (
            error,
            result = null
        ) => {

            if (finished) {
                return;
            }


            finished = true;


            clearTimeout(
                killTimer
            );


            if (error) {
                reject(error);
            } else {
                resolve(result);
            }

        };


        const killTimer =
            setTimeout(() => {

                if (finished) {
                    return;
                }


                timedOut = true;


                child.kill();


                finish(
                    null,
                    {
                        timeout: true,
                        risultati:
                            testCases.map(tc => ({
                                id: tc.id,
                                titolo: tc.nome_test,
                                passato: false,
                                risultato:
                                    "Esecuzione terminata per timeout."
                            }))
                    }
                );

            }, timeout + 1000);


        child.stdout.on(
            "data",
            chunk => {

                if (
                    stdout.length <
                    MAX_OUTPUT
                ) {

                    stdout +=
                        chunk.toString(
                            "utf8"
                        );

                }


                if (
                    stdout.length >
                    MAX_OUTPUT
                ) {

                    child.kill();


                    finish(
                        new Error(
                            "Output del programma troppo grande."
                        )
                    );

                }

            }
        );


        child.stderr.on(
            "data",
            chunk => {

                if (
                    stderr.length <
                    MAX_OUTPUT
                ) {

                    stderr +=
                        chunk.toString(
                            "utf8"
                        );

                }

            }
        );


        child.on(
            "error",
            error => {

                finish(
                    error
                );

            }
        );


        child.on(
            "close",
            code => {

                if (finished) {
                    return;
                }


                if (timedOut) {
                    return;
                }


                if (!stdout.trim()) {

                    finish(
                        new Error(
                            stderr ||
                            `Sandbox terminata con codice ${code}.`
                        )
                    );

                    return;
                }


                let result;


                try {

                    result =
                        JSON.parse(
                            stdout.trim()
                        );

                } catch (e) {

                    finish(
                        new Error(
                            stderr ||
                            "Risposta non valida dalla sandbox."
                        )
                    );

                    return;
                }


                if (!result.success) {

                    finish(
                        new Error(
                            result.error ||
                            "Errore interno della sandbox."
                        )
                    );

                    return;
                }


                finish(
                    null,
                    {
                        timeout: false,
                        risultati:
                            result.risultati
                    }
                );

            }

        );


        child.stdin.write(
            payload
        );


        child.stdin.end();

    });

}


module.exports = {
    executeInProcess
};
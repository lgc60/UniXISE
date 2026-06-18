const express = require("express");
const router = express.Router();
const db = require("../../conn/db");



// =========================================================================
// ROUTE GET PER CARICARE RISPOSTE UTENTE CON PUNTEGGIO
// =========================================================================
router.get("/punteggi/:id_esercitazione", async (req, res) => {
    try {
        const idUtente = req.session.user.id;
        const idEsercitazione = req.params.id_esercitazione;

        const [results] = await db.execute(
            `
            SELECT
                id_esercizio,
                risposta,
                esito_test_case,
                punteggio
            FROM risposte_utente
            WHERE id_utente = ? AND id_esercitazione = ?
            `,
            [
                idUtente,
                idEsercitazione
            ]
        );

        // assegnamento "corretta", "parzialmente corretta", "errata"
        for(let exs of results){

            if(exs["punteggio"] === null){
                exs["valutazione"] = "NON_VALUTABILE"
                continue
            }

            let punteggio_es = Number(exs["punteggio"])
            
            if(punteggio_es >= 0.8) exs["valutazione"] = "CORRETTA"
            else if(punteggio_es < 0.8 && punteggio_es >= 0.2) exs["valutazione"] = "PARZIALMENTE_CORRETTA"
            else if(punteggio_es < 0.2) exs["valutazione"] = "ERRATA"
            
        }
        
        res.json(results);

    } catch (err) {
        console.log(err.message)
        res.status(500).json(err);
    }
});



// =========================================================================
// ROUTE GET PER CARICARE INFORMAZIONI ESERCITAZIONE
// =========================================================================
router.get("/:id_esercitazione", async (req, res) => {
    try {
        const idUtente = req.session.user.id;
        const idEsercitazione = req.params.id_esercitazione;

        const [results] = await db.execute(
            `
            SELECT DISTINCT esercitazioni.*
            FROM esercitazioni, utenti, materie
            WHERE esercitazioni.id_utente = utenti.id
            AND esercitazioni.id_materia = materie.id
            AND esercitazioni.id_utente = ?
            AND esercitazioni.id = ?
            `,
            [idUtente, idEsercitazione]
        );

        if (results.length === 0) {
            return res.status(403).json({ errore: "Esercitazione non trovata o non autorizzata" });
        }

        res.json(results);
    } catch (err) {
        console.log(err.message)
        res.status(500).json(err);
    }
});



// export del router
module.exports = router;
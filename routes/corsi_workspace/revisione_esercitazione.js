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
                risposte_utente.id_esercizio,
                risposte_utente.risposta,
                risposte_utente.esito_test_case,
                risposte_utente.punteggio
            FROM risposte_utente, esercitazioni
            WHERE risposte_utente.id_utente = ? AND risposte_utente.id_esercitazione = ? AND esercitazioni.consegnata = 1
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






// export del router
module.exports = router;
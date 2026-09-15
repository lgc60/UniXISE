const express = require("express");
const router = express.Router();
const db = require("../../conn/db");

const { requireAuth, unipiParamGuard, getIdMateriaDaEsercitazione } = require("../middleware/authorization");
router.use(requireAuth());
router.param("id_esercitazione", unipiParamGuard(getIdMateriaDaEsercitazione));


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
                ru.id_esercizio,
                ru.risposta,
                ru.esito_test_case,
                ru.punteggio,
                ex.id_esercizio_padre,
                op.id AS id_corretta,
                op.testo_opzione
            FROM risposte_utente ru
            -- 1. Collega la risposta all'esercitazione per verificare che sia consegnata
            JOIN esercitazioni e 
                ON ru.id_esercitazione = e.id
            -- 1b. Serve per sapere se questa riga è una sotto-domanda di un container
            JOIN esercizi ex
                ON ru.id_esercizio = ex.id
            -- 2. LEFT JOIN per prendere l'opzione corretta SE esiste (per scelte multiple),
            -- senza scartare gli esercizi che non ne hanno (es. codice)
            LEFT JOIN opzioni_risposta op 
                ON ru.id_esercizio = op.id_esercizio AND op.corretta = 1
            WHERE ru.id_utente = ? 
              AND ru.id_esercitazione = ? 
              AND e.consegnata = 1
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
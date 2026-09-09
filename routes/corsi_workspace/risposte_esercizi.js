const express = require("express");
const router = express.Router();
const db = require("../../conn/db");

const { requireAuth } = require("../middleware/authorization");

router.use(requireAuth());



// =========================================================================
// ROUTE POST PER SALVATAGGIO RISPOSTE UTENTE
// =========================================================================
router.post("/", async (req, res) => {
    try {
        const idUtente = req.session.user.id
        const {
            idEsercitazione,
            idEsercizio,
            risposta,
            esitoTestCase
        } = req.body;

        await db.execute(
            `
            INSERT INTO risposte_utente
            (
                id_utente,
                id_esercitazione,
                id_esercizio,
                risposta,
                esito_test_case
            )
            VALUES (?, ?, ?, ?, ?)

            ON DUPLICATE KEY UPDATE
                risposta = VALUES(risposta),
                esito_test_case = VALUES(esito_test_case),
                data_ora = CURRENT_TIMESTAMP
            `,
            [
                idUtente,
                idEsercitazione,
                idEsercizio,
                JSON.stringify(risposta),
                JSON.stringify(esitoTestCase),
            ]
        );

        res.json({
            success: true
        });
    } catch (err) {
        console.log(err.message)
        res.status(500).json(err);
    }
});




// =========================================================================
// ROUTE GET PER CARICARE RISPOSTE UTENTE
// =========================================================================
router.get("/", async (req, res) => {
    try {
        const idUtente = req.session.user.id;
        const idEsercitazione = req.query.idEsercitazione;

        const [results] = await db.execute(
            `
            SELECT
                id_esercizio,
                risposta,
                esito_test_case
            FROM risposte_utente
            WHERE id_utente = ? AND id_esercitazione = ?
            `,
            [
                idUtente,
                idEsercitazione
            ]
        );
        res.json(results);
    } catch (err) {
        console.log(err.message)
        res.status(500).json(err);
    }
});


// export del router
module.exports = router;
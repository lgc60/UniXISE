const express = require("express");
const router = express.Router();
const db = require("../../conn/db");

const { requireAuth, unipiParamGuard, getIdMateriaDaEsercizio } = require("../middleware/authorization");
const { risolviImmaginiInRighe } = require("../../services/immagini");
router.use(requireAuth());
router.param("id", unipiParamGuard(getIdMateriaDaEsercizio)); // copre /:id/opzioni e /:id



// =========================================================================
// ROUTE GET: recupero delle opzioni di risposta da usare negli esercizi nelle tabs
// =========================================================================
router.get("/:id/opzioni", async (req, res) => {
    try {
        const [results] = await db.execute(
            `
            SELECT
                id,
                testo_opzione
            FROM opzioni_risposta
            WHERE id_esercizio = ?
            `,
            [req.params.id]
        );
        res.json(results);
    } catch (err) {
        res.status(500).json(err);
    }
});



// =========================================================================
// ROUTE GET: recupero esercizio, con eventuali figli se è un container
// =========================================================================
router.get("/:id", async (req, res) => {
    try {
        const idEsercizio = req.params.id;

        const [esercizioRows] = await db.execute(
            `SELECT * FROM esercizi WHERE id = ?`,
            [idEsercizio]
        );

        if (!esercizioRows.length) {
            return res.status(404).json({ errore: "Esercizio non trovato" });
        }

        const esercizio = esercizioRows[0];

        const [figli] = await db.execute(
            `
            SELECT * FROM esercizi
            WHERE id_esercizio_padre = ?
            ORDER BY ordine_nel_gruppo ASC
            `,
            [idEsercizio]
        );

        // <img src="image:ID"> → percorso reale in /uploads/images
        await risolviImmaginiInRighe([esercizio, ...figli]);

        if (figli.length) {
            for (const figlio of figli) {
                const [opzioni] = await db.execute(
                    `SELECT id, testo_opzione, corretta FROM opzioni_risposta WHERE id_esercizio = ?`,
                    [figlio.id]
                );
                figlio.opzioni_risposta = opzioni;
            }
            esercizio.figli = figli;
        }

        res.json(esercizio);
    } catch (err) {
        res.status(500).json(err);
    }
});




// export del router
module.exports = router;

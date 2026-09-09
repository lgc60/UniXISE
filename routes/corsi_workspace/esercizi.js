const express = require("express");
const router = express.Router();
const db = require("../../conn/db");

const { requireAuth } = require("../middleware/authorization");

router.use(requireAuth());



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




// export del router
module.exports = router;
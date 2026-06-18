const express = require("express");
const router = express.Router();

const db = require("../../conn/db");


/* GET TEST CASE STATICI */

router.get("/", async (req, res) => {

    try {

        const idEsercizio =
            req.query.idEsercizio;

        const [rows] =
            await db.execute(
                `
                SELECT
                    id,
                    nome_test,
                    codice_test,
                    visibile
                FROM test_case
                WHERE id_esercizio = ?
                ORDER BY id
                `,
                [idEsercizio]
            );

        res.json(rows);

    }
    catch(err){

        console.error(err);

        res.status(500).json({
            errore:
                "Errore recupero test case"
        });

    }

});






module.exports = router;
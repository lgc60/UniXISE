const express = require("express");
const router = express.Router();

const db = require("../../conn/db");

const { requireAuth, unipiGuard, getIdMateriaDaEsercizio } = require("../middleware/authorization");
router.use(requireAuth());


/* GET TEST CASE STATICI */

router.get("/", unipiGuard(req => getIdMateriaDaEsercizio(req.query.idEsercizio)), async (req, res) => {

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
        
        // se il test case è settato come non visibile, imposta il codice a null prima di inviare la risposta al client
        for(let testcase of rows){
            if(testcase["visibile"] === 0){
                testcase["codice_test"] = null
            }
        }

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
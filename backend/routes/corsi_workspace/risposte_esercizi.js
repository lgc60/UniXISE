const express = require("express");
const router = express.Router();
const db = require("../../conn/db");

const { requireAuth, unipiGuard, getIdMateriaDaEsercitazione } = require("../middleware/authorization");
router.use(requireAuth());



// =========================================================================
// ROUTE POST PER SALVATAGGIO RISPOSTE UTENTE
// =========================================================================
router.post("/", unipiGuard(req => getIdMateriaDaEsercitazione(req.body.idEsercitazione)), async (req, res) => {

    const conn = await db.getConnection();
    try {
        const idUtente = req.session.user.id;
        const {
            idEsercitazione,
            idEsercizio,
            risposta,
            esitoTestCase,
            idEsercizioPadre,
            modalitaPunteggio,
            risposteGruppo
        } = req.body;

        await conn.beginTransaction();

        // FOR UPDATE: una consegna contemporanea attende la fine del salvataggio
        const [[esercitazione]] = await conn.execute(
            `
            SELECT consegnata
            FROM esercitazioni
            WHERE id = ? AND id_utente = ?
            FOR UPDATE
            `,
            [idEsercitazione, idUtente]
        );

        if (!esercitazione) {
            await conn.rollback();
            return res.status(404).json({ errore: "Esercitazione non trovata." });
        }

        if (esercitazione.consegnata) {
            await conn.rollback();
            return res.status(409).json({ errore: "Esercitazione già consegnata." });
        }

        if (idEsercizioPadre && Array.isArray(risposteGruppo)) {
            const punteggiFigli = [];

            for (const r of risposteGruppo) {
                await conn.execute(
                    `
                    INSERT INTO risposte_utente
                    (id_utente, id_esercitazione, id_esercizio, risposta, esito_test_case, punteggio)
                    VALUES (?, ?, ?, ?, ?, ?)
                    ON DUPLICATE KEY UPDATE
                        risposta = VALUES(risposta),
                        esito_test_case = VALUES(esito_test_case),
                        punteggio = VALUES(punteggio),
                        data_ora = CURRENT_TIMESTAMP
                    `,
                    [
                        idUtente,
                        idEsercitazione,
                        r.idEsercizio,
                        JSON.stringify(r.risposta),
                        JSON.stringify(r.esitoTestCase || null),
                        r.punteggio ?? null
                    ]
                );
                punteggiFigli.push(r.punteggio ?? 0);
            }

            const punteggioGruppo = modalitaPunteggio === "TUTTO_O_NIENTE"
                ? (punteggiFigli.every(p => p === 1) ? 1 : 0)
                : (punteggiFigli.reduce((a, b) => a + b, 0) / punteggiFigli.length);

            await conn.execute(
                `
                INSERT INTO risposte_utente
                (id_utente, id_esercitazione, id_esercizio, risposta, punteggio)
                VALUES (?, ?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE
                    punteggio = VALUES(punteggio),
                    data_ora = CURRENT_TIMESTAMP
                `,
                [idUtente, idEsercitazione, idEsercizioPadre, JSON.stringify(risposteGruppo), punteggioGruppo]
            );

            await conn.commit();
            return res.json({ success: true, punteggio: punteggioGruppo });
        }

        await conn.execute(
            `
            INSERT INTO risposte_utente
            (id_utente, id_esercitazione, id_esercizio, risposta, esito_test_case)
            VALUES (?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
                risposta = VALUES(risposta),
                esito_test_case = VALUES(esito_test_case),
                data_ora = CURRENT_TIMESTAMP
            `,
            [idUtente, idEsercitazione, idEsercizio, JSON.stringify(risposta), JSON.stringify(esitoTestCase)]
        );

        await conn.commit();
        res.json({ success: true });
    } catch (err) {
        await conn.rollback();
        console.log(err.message);
        res.status(500).json(err);
    } finally {
        conn.release();
    }
});




// =========================================================================
// ROUTE GET PER CARICARE RISPOSTE UTENTE
// =========================================================================
router.get("/", unipiGuard(req => getIdMateriaDaEsercitazione(req.query.idEsercitazione)), async (req, res) => {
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

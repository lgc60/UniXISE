const express = require("express");
const router = express.Router();
const db = require("../../conn/db"); 

const { requireAuth, unipiParamGuard, unipiGuard } = require("../middleware/authorization");
router.use(requireAuth());
router.param("idMateria", unipiParamGuard()); // copre /esame_fatto_oggi/:idMateria e /durata_per_esercizio/:idMateria





// route get per vedere se l'esame è già stato sottomesso oggi
router.get("/esame_fatto_oggi/:idMateria", async (req, res) => {
    const idUtente = req.session.user.id
    const idMateria = req.params.idMateria

    try {
        const [resp] = await db.execute(
            'SELECT * FROM esercitazioni WHERE tipo = "ESAME" AND DATE(data_ora_inizio) = CURDATE() AND id_utente = ? AND id_materia = ?', [idUtente, idMateria]
        )

        if(resp.length === 0) res.json(false)
        else res.json(true)

    } catch (e){
        res.status(500).json(e)
    }
})




// route get per vedere la durata di ogni esercizio nelle simulazioni d'esame
router.get("/durata_per_esercizio/:idMateria", async (req, res) => {
    const idMateria = req.params.idMateria

    try {
        const [durataPerEsercizio] = await db.execute(`SELECT minuti_per_es_simulazione FROM materie WHERE id = ?`, [idMateria])

        res.json(durataPerEsercizio[0])

    } catch (e){
        res.status(500).json(e)
    }
})






// =========================================================================
// POST PER INIZIO SIMULAZIONE ESAME (POST /api/simulazioni_esami)
// =========================================================================
router.post("/ESAME", unipiGuard(req => req.body.idMateria), async (req, res) => {
    const idUtente = req.session.user.id
    
    try {

        const { idMateria, tags, durataPerEsercizio } = req.body;


        const [esamiOggi] =
    await db.execute(
        `
        SELECT id
        FROM esercitazioni
        WHERE id_utente = ?
        AND id_materia = ?
        AND tipo = 'ESAME'
        AND DATE(data_ora_inizio) = CURDATE()
        `,
        [idUtente, idMateria]
    );

    // se è già stato sottomesso un esame, ritorna l'errore al client
if (esamiOggi.length > 0) {

    return res.status(400).json({errore: "Hai già eseguito un esame oggi per questa materia" });

}

        const tagRichiesti = req.body.tags;


        // Elimina automaticamente eventuali duplicati
        const eserciziUnici = new Map();

        for (const tag of tagRichiesti) {

            console.log(
                `Ricerca esercizi per tag ${tag.tag} (${tag.quantita})`
            );

            const [esercizi] = await db.execute(
                `
                SELECT DISTINCT
                    esercizi.id,
                    esercizi.titolo,
                    esercizi.tipo
                FROM esercizi
                INNER JOIN esercizi_tag
                    ON esercizi.id = esercizi_tag.id_esercizio
                WHERE esercizi_tag.id_tag = ?
                AND esercizi.tipo = "ESAME"
                ORDER BY RAND()
                LIMIT ?
                `,
                [
                    tag.tag,
                    tag.quantita
                ]
            );

            console.log(
                `Trovati ${esercizi.length} esercizi per il tag ${tag.tag}`
            );

            for (const esercizio of esercizi) {

                eserciziUnici.set(
                    esercizio.id,
                    esercizio
                );

            }
        }

        console.log(
            "Numero esercizi unici:",
            eserciziUnici.size,
            "Durata tempo per esercizio:",
            durataPerEsercizio
        );

        const durataMinuti = eserciziUnici.size * durataPerEsercizio;
        const dataScadenza = new Date(Date.now() + durataMinuti * 60 * 1000);
        const dataScadenzaRevisione = new Date(Date.now() + 24 * 60 * 60 * 1000);

        const [result] = await db.execute(
            `
            INSERT INTO esercitazioni (id_utente, id_materia, tipo, data_ora_scadenza, data_ora_scadenza_revisione)
            VALUES (?, ?, "ESAME", ?, ?)
            `, [idUtente, idMateria, dataScadenza, dataScadenzaRevisione]
        );

        const idEsercitazione = result.insertId;

        console.log("Esercitazione creata:", idEsercitazione);
        console.log("Tag richiesti:", tagRichiesti);



        let ordine = 1;

        for (const esercizio of eserciziUnici.values()) {

            await db.execute(
                `
                INSERT INTO esercizi_esercitazioni
                (
                    id_esercitazione,
                    id_esercizio,
                    ordine_esercizio
                )
                VALUES (?, ?, ?)
                `,
                [
                    idEsercitazione,
                    esercizio.id,
                    ordine
                ]
            );

            console.log(
                "Associato esercizio",
                esercizio.id,
                "all'esercitazione",
                idEsercitazione
            );

            ordine++;
        }

        res.json({
            idEsercitazione
        });

    } catch (err) {

        console.error(err);

        res.status(500).json({
            errore: "Errore durante la generazione dell'esercitazione"
        });

    }
});









// ESPORTA IL ROUTER
module.exports = router;
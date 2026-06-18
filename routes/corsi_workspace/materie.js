const express = require("express");
const router = express.Router();
const db = require("../../conn/db");




// =========================================================================
// GETTING PER RESPONSABILI DELLA MATERIA CON ID
// =========================================================================
router.get("/responsabili/:idMateria", async (req, res) => {
    try {
        const [results] = await db.execute(
            `
            SELECT DISTINCT 
                u.nome,
                u.cognome
            FROM utenti u
            JOIN permessi_ruoli_utenti pru ON u.id = pru.id_utente
            JOIN ruoli r ON r.id = pru.id_ruolo
            LEFT JOIN materie m ON m.id = pru.id_materia
            WHERE 
                (r.nome_ruolo = 'MANAGER' AND m.id = ?) 
                OR 
                (r.nome_ruolo = 'SUPERUSER');
            `,
            [req.params.idMateria]
        );

        res.json(results);
        
    } catch (err) {
        res.status(500).json(err);
    }
});






// =========================================================================
// GETTING DEI TAG PER INIZIO ESERCITAZIONE SU UNA MATERIA (PUBBLICI O D'ESAME)
// =========================================================================
router.get("/:idMateria/:tipoTag/tags", async (req, res) => {
    const idMateria = req.params.idMateria
    const tipoTag = req.params.tipoTag
    try {
        const [results] = await db.execute(
            `
            SELECT
                tag.id,
                tag.nome_tag,
                COUNT(esercizi_tag.id_esercizio) AS quantita_esercizi,
                esercizi.tipo
            FROM tag, esercizi, esercizi_tag
            WHERE tag.id = esercizi_tag.id_tag
            AND esercizi.id = esercizi_tag.id_esercizio
            AND esercizi.tipo = ?
            AND tag.tipo = ?
            AND tag.id_materia = ?
            GROUP BY tag.id, tag.nome_tag
            `,
            [tipoTag, tipoTag, idMateria]
        );
        res.json(results);
    } catch (err) {
        res.status(500).json(err);
    }
});





// =========================================================================
// ROUTE GET INFORMAZIONI DI STATISTICA PER PAGINA DEL CORSO
// =========================================================================
router.get("/:idMateria/count_tags_exercises", async (req, res) => {
    const idMateria = req.params.idMateria

    try {
        const [results] = await db.execute(
            `
            SELECT DISTINCT
                COUNT(CASE WHEN esercizi.tipo = "PUBBLICO" THEN 1 END) AS q_esercizi_non_esame,
                COUNT(CASE WHEN esercizi.tipo = "ESAME" THEN 1 END) AS q_esercizi_esame,
                COUNT(tag.id) AS q_tags
            FROM tag, esercizi, esercizi_tag
            WHERE tag.id = esercizi_tag.id_tag
            AND esercizi.id = esercizi_tag.id_esercizio
            AND tag.id_materia = ?
            `,
            [idMateria]
        );
        res.json(results[0]);
    } catch (err) {
        res.status(500).json(err);
    }
});





// =========================================================================
// ROUTE GET ESERCITAZIONI COMPLETATE E NON
// =========================================================================
router.get("/esercitazioni_lista", async (req, res) => {
    try {
        const idMateria = req.query.idMateria;
        const idUtente = req.session.user.id
 
        // ottenimento risultati per esercitazione con tag
        const [results] = await db.execute(
            `
            SELECT DISTINCT
    esercitazioni.id,
    esercitazioni.data_ora_inizio,
    esercitazioni.consegnata,
    GROUP_CONCAT(DISTINCT tag.nome_tag) AS tags
FROM esercitazioni
INNER JOIN utenti
    ON esercitazioni.id_utente = utenti.id
INNER JOIN materie
    ON esercitazioni.id_materia = materie.id
INNER JOIN esercizi_esercitazioni
    ON esercitazioni.id = esercizi_esercitazioni.id_esercitazione
INNER JOIN esercizi
    ON esercizi_esercitazioni.id_esercizio = esercizi.id
INNER JOIN esercizi_tag
    ON esercizi.id = esercizi_tag.id_esercizio
INNER JOIN tag
    ON esercizi_tag.id_tag = tag.id
WHERE utenti.id = ?
AND materie.id = ?
GROUP BY
    esercitazioni.id,
    esercitazioni.data_ora_inizio
ORDER BY esercitazioni.data_ora_inizio DESC
            `, [idUtente, idMateria]
        );


        // parsing risultati ottenuti
        const parsed = results.map(row => ({
                ...row,
                tags: row.tags ? row.tags.split(',') : []
        }));

        res.json(parsed);

    } catch (err) {
        res.status(500).json(err);
    }
});








// =========================================================================
// GETTING PER MATERIE CON ID
// =========================================================================
router.get("/:idMateria", async (req, res) => {
    try {
        const [results] = await db.execute(
            `
            SELECT
                materie.id,
                materie.nome_materia
            FROM materie
            WHERE materie.id = ?
            `,
            [req.params.idMateria]
        );

        if (results.length === 0) {
            return res.status(404).json({
                errore: "Materia non trovata"
            });
        }

        res.json(results[0]);
    } catch (err) {
        res.status(500).json(err);
    }
});







// =========================================================================
// ROUTE GETTING CORSI/MATERIE
// =========================================================================
router.get("/", async (req, res) => {
    try {
        const [results] = await db.execute(
            "SELECT materie.id AS id_materia, materie.nome_materia, materie.descrizione, utenti.nome, utenti.cognome FROM materie INNER JOIN utenti ON materie.id_responsabile = utenti.id"
        );
        res.json(results);
    } catch (err) {
        res.status(500).json(err);
    }
});






// export del router
module.exports = router;
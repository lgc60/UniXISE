const express = require("express");
const router = express.Router();
const db = require("../../conn/db");

const { requireAuth } = require("../middleware/authorization");



// protezione route sottostanti
router.use(requireAuth())



// GET STATISTICHE GENERALI UTENTI (NUMERO ESERCITAZIONI, SIMULAZIONI E PUNTI)

router.get("/stats/:idMateria", async (req, res) => {
    try {
    const idMateria = req.params.idMateria;

    // 1. Prendiamo solo gli utenti che hanno registrato attività (esercitazioni o punti) in QUESTA materia
    const [listaUtenti] = await db.query(`
        SELECT DISTINCT utenti.id, utenti.nome 
        FROM utenti
        WHERE utenti.id IN (
            SELECT id_utente FROM esercitazioni WHERE id_materia = ?
        ) OR utenti.id IN (
            SELECT id_utente FROM storico_punti WHERE id_materia = ?
        )
    `, [idMateria, idMateria]);

    // 2. Contiamo le esercitazioni per ogni utente filtrate per materia
    const [conteggioEsercitazioni] = await db.query(`
        SELECT utenti.id AS id_utente, esercitazioni.tipo, COUNT(esercitazioni.id) AS quantita
        FROM utenti, esercitazioni
        WHERE utenti.id = esercitazioni.id_utente 
          AND esercitazioni.id_materia = ?
        GROUP BY utenti.id, esercitazioni.tipo
    `, [idMateria]);

    // 3. Prendiamo lo storico punti di tutti gli utenti filtrato per materia
    const [tuttiIStorici] = await db.query(`
        SELECT storico_punti.id, storico_punti.id_utente, storico_punti.tipo, 
               storico_punti.denominazione_evento, storico_punti.punti, storico_punti.data_ora_operazione 
        FROM utenti, storico_punti
        WHERE utenti.id = storico_punti.id_utente 
          AND storico_punti.id_materia = ?
        ORDER BY storico_punti.data_ora_operazione DESC
    `, [idMateria]);

    // 4. Uniamo i dati in JavaScript per mappare la risposta finale
    const rispostaFinale = listaUtenti.map(utente => {
        
        // Cerca i conteggi di questo utente nella query delle esercitazioni
        const esercitazioniUtente = conteggioEsercitazioni.filter(e => e.id_utente === utente.id);
        
        const esameRow = esercitazioniUtente.find(e => e.tipo === 'ESAME');
        const esercitazioneRow = esercitazioniUtente.find(e => e.tipo === 'ESERCITAZIONE');
        
        const numero_simulazioni = esameRow ? esameRow.quantita : 0;
        const numero_esercitazioni = esercitazioneRow ? esercitazioneRow.quantita : 0;

        const storicoUtente = tuttiIStorici.filter(log => log.id_utente === utente.id);

        // Calcoliamo il saldo specifico per questa materia
        const saldoCalcolato = storicoUtente.reduce((acc, log) => {
            if (log.tipo === 'AGGIUNTA') return acc + log.punti;
            if (log.tipo === 'RIMOZIONE') return acc - log.punti;
            return acc;
        }, 0);

        return {
            id_utente: utente.id,
            nome: utente.nome,
            numero_esercitazioni: numero_esercitazioni,
            numero_simulazioni: numero_simulazioni,
            punti: {
                saldo: saldoCalcolato,
                storico: storicoUtente
            }
        };
    });

    // Invia la risposta finale al frontend
    res.json(rispostaFinale);

} catch (error) {
    console.error("Errore nel recupero delle statistiche per materia:", error);
    res.status(500).json({ error: "Errore interno del server" });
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
            AND tag.id_materia = ?
            GROUP BY tag.id, tag.nome_tag
            `,
            [tipoTag, idMateria]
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
    const idMateria = req.params.idMateria;

    try {
        // Usiamo le JOIN esplicite e il DISTINCT dentro i COUNT per non duplicare i dati
        const [results] = await db.execute(
            `
            SELECT 
                COUNT(DISTINCT CASE WHEN e.tipo = 'PUBBLICO' THEN e.id END) AS q_esercizi_non_esame,
                COUNT(DISTINCT CASE WHEN e.tipo = 'ESAME' THEN e.id END) AS q_esercizi_esame,
                COUNT(DISTINCT t.id) AS q_tags
            FROM tag t
            LEFT JOIN esercizi_tag et ON t.id = et.id_tag
            LEFT JOIN esercizi e ON e.id = et.id_esercizio
            WHERE t.id_materia = ?
            `,
            [idMateria]
        );
        
        res.json(results[0]);
    } catch (err) {
        console.error(err);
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
    esercitazioni.tipo,
    esercitazioni.data_ora_scadenza,
    esercitazioni.data_ora_scadenza_revisione,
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
// GETTING PER MATERIE CON ID (info e responsabili)
// =========================================================================
router.get("/:idMateria", async (req, res) => {
    try {

        // info materia
        const [results_materia] = await db.execute(
            `
            SELECT
                materie.id,
                materie.nome_materia,
                materie.descrizione,
                materie.max_esercizi_esercitazione,
                materie.max_esercizi_esame
            FROM materie
            WHERE materie.id = ?
            `,
            [req.params.idMateria]
        );

        // elenco responsabili
        const [results_responsabili_materia] = await db.execute(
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
        

        if (results_materia.length === 0) {
            return res.status(404).json({
                errore: "Materia non trovata"
            });
        }

        const results = {
            info_materia: results_materia[0],
            elenco_responsabili: results_responsabili_materia
        }


        res.json(results);

    } catch (err) {
        res.status(500).json(err);
    }
});







// =========================================================================
// ROUTE GETTING CORSI/MATERIE
// =========================================================================
router.get("/", async (req, res) => {
    try {

        const [elenco_materie] = await db.execute(
            `
            SELECT DISTINCT
                materie.id,
                materie.nome_materia,
                materie.descrizione
            FROM materie
            `
        );

        for(let materia of elenco_materie){
            // seleziona tutti i responsabili della materia
            const [elenco_responsabili_materia] = await db.execute(
            `
            SELECT DISTINCT
                utenti.id,
                utenti.nome,
                utenti.cognome
            FROM materie, utenti, permessi_ruoli_utenti
            WHERE utenti.id = permessi_ruoli_utenti.id_utente
            AND ((materie.id = permessi_ruoli_utenti.id_materia) OR (permessi_ruoli_utenti.id_materia IS NULL AND permessi_ruoli_utenti.id_ruolo = 3))
            AND materie.id = ?
            `, [materia.id]
            );

            materia["elenco_responsabili"] = elenco_responsabili_materia
        }



        res.json(elenco_materie);
    } catch (err) {
        res.status(500).json(err);
    }
});






// export del router
module.exports = router;
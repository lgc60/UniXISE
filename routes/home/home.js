const express = require("express");
const router = express.Router();
const db = require("../../conn/db"); 


const { requireAuth } = require("../middleware/authorization");



// protezione route sottostanti
router.use(requireAuth())



// GET STATISTICHE GENERALI UTENTI (NUMERO ESERCITAZIONI, SIMULAZIONI E PUNTI)

router.get("/stats", async (req, res) => {
    try {
    // 1. Prendiamo tutti gli utenti base
    const [listaUtenti] = await db.query(`SELECT id, nome FROM utenti`);

    // 2. Contiamo le esercitazioni per ogni utente
    const [conteggioEsercitazioni] = await db.query(`
        SELECT utenti.id AS id_utente, esercitazioni.tipo, COUNT(esercitazioni.id) AS quantita
        FROM utenti, esercitazioni
        WHERE utenti.id = esercitazioni.id_utente
        GROUP BY utenti.id, esercitazioni.tipo
    `);

    // 3. Prendiamo tutto lo storico punti di tutti gli utenti
    const [tuttiIStorici] = await db.query(`
        SELECT storico_punti.id, storico_punti.id_utente, storico_punti.id_materia, storico_punti.tipo, 
               storico_punti.denominazione_evento, storico_punti.punti, storico_punti.data_ora_operazione 
        FROM utenti, storico_punti
        WHERE utenti.id = storico_punti.id_utente
        ORDER BY storico_punti.data_ora_operazione DESC
    `);

    // 4. Uniamo i dati in JavaScript per mappare la risposta finale
    const rispostaFinale = listaUtenti.map(utente => {
        
        // Cerca i conteggi di questo utente nella query delle esercitazioni
        const esercitazioniUtente = conteggioEsercitazioni.filter(e => e.id_utente === utente.id);
        
        const esameRow = esercitazioniUtente.find(e => e.tipo === 'ESAME');
        const esercitazioneRow = esercitazioniUtente.find(e => e.tipo === 'ESERCITAZIONE');
        
        const numero_simulazioni = esameRow ? esameRow.quantita : 0;
        const numero_esercitazioni = esercitazioneRow ? esercitazioneRow.quantita : 0;

        const storicoUtente = tuttiIStorici.filter(log => log.id_utente === utente.id);

        // Calcoliamo il saldo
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
    console.error("Errore nel recupero delle statistiche globali:", error);
    res.status(500).json({ error: "Errore interno del server" });
}
});









// ESPORTA IL ROUTER
module.exports = router;
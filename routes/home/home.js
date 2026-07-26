const express = require("express");
const router = express.Router();
const db = require("../../conn/db"); 


const { requireAuth } = require("../middleware/authorization");



// protezione route sottostanti
router.use(requireAuth())



// GET STATISTICHE GENERALI UTENTI (ORDINATE PER SALDO PUNTI CON POSIZIONE IN CLASSIFICA)

router.get("/stats", async (req, res) => {
    try {
        // 1. Prendiamo tutti gli utenti base
        const [listaUtenti] = await db.query(`SELECT id, nome FROM utenti`);

        // 2. Contiamo le esercitazioni per ogni utente
        const [conteggioEsercitazioni] = await db.query(`
            SELECT id_utente, tipo, COUNT(id) AS quantita
            FROM esercitazioni
            GROUP BY id_utente, tipo
        `);

        // 3. Prendiamo tutto lo storico punti di tutti gli utenti
        const [tuttiIStorici] = await db.query(`
            SELECT id, id_utente, id_materia, tipo, 
                   denominazione_evento, punti, data_ora_operazione 
            FROM storico_punti
            ORDER BY data_ora_operazione DESC
        `);

        // 4. Mappiamo i dati e calcoliamo i saldi
        const utentiElaborati = listaUtenti.map(utente => {
            
            // Cerca i conteggi di questo utente
            const esercitazioniUtente = conteggioEsercitazioni.filter(e => e.id_utente === utente.id);
            
            const esameRow = esercitazioniUtente.find(e => e.tipo === 'ESAME');
            const esercitazioneRow = esercitazioniUtente.find(e => e.tipo === 'ESERCITAZIONE');
            
            const numero_simulazioni = esameRow ? Number(esameRow.quantita) : 0;
            const numero_esercitazioni = esercitazioneRow ? Number(esercitazioneRow.quantita) : 0;

            const storicoUtente = tuttiIStorici.filter(log => log.id_utente === utente.id);

            // Calcolo del saldo punti
            const saldoCalcolato = storicoUtente.reduce((acc, log) => {
                const puntiNum = Number(log.punti) || 0;
                if (log.tipo === 'AGGIUNTA') return acc + puntiNum;
                if (log.tipo === 'RIMOZIONE') return acc - puntiNum;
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

        // 5. Ordiniamo per saldo decrescente (dal più alto al più basso)
        utentiElaborati.sort((a, b) => b.punti.saldo - a.punti.saldo);

        // 6. Aggiungiamo la posizione in classifica (1, 2, 3...)
        const rispostaFinale = utentiElaborati.map((utente, index) => ({
            posizione_classifica: index + 1,
            ...utente
        }));

        // Invia la risposta finale al frontend
        res.json(rispostaFinale);

    } catch (error) {
        console.error("Errore nel recupero delle statistiche globali:", error);
        res.status(500).json({ error: "Errore interno del server" });
    }
});









// ESPORTA IL ROUTER
module.exports = router;
const express = require("express");
const router = express.Router();
const db = require("../../conn/db");
const bcrypt = require("bcrypt");

const { requireAuth } = require("../middleware/authorization");









// REGISTRAZIONE (POST)

router.post("/register", async (req, res) => {
 
    try {
 
        const { nome, cognome, email, password } = req.body;
 
        if (!nome || !cognome || !email || !password) {
            return res.status(400).json({ errore: "Campi mancanti" });
        }
 
        const [rows] = await db.query(
            "SELECT id FROM utenti WHERE email = ?",
            [email]
        );
 
        if (rows.length > 0) {
            return res.status(409).json({ errore: "Email già registrata" });
        }
 
        const hash = await bcrypt.hash(password, 10);
 
        const [result] = await db.query(
            "INSERT INTO utenti(nome, cognome, email, password_hash) VALUES (?, ?, ?, ?)",
            [nome, cognome, email, hash]
        );
 
        res.json({
            success: true,
            idUtente: result.insertId
        });
 
    }
    catch (err) {
 
        console.error(err);
        res.status(500).json({ errore: "Errore del server" });
 
    }
 
});







// LOGIN

router.post("/login", async (req, res) => {
 
    try {
 
        const { email, password } = req.body;
 
        if (!email || !password) {
            return res.status(400).json({ errore: "Campi mancanti" });
        }
 
        const [rows] = await db.query(
            "SELECT * FROM utenti WHERE email = ?",
            [email]
        );
 
        if (rows.length === 0) {
            return res.status(401).json({ errore: "Credenziali non valide" });
        }
 
        const utente = rows[0];
 
        const ok = await bcrypt.compare(
            password,
            utente.password_hash
        );
 
        if (!ok) {
            return res.status(401).json({ errore: "Credenziali non valide" });
        }
 
        req.session.user = {
            id: utente.id,
            nome: utente.nome,
            cognome: utente.cognome,
            email: utente.email
        };
 
        res.json({
            success: true,
            user: req.session.user
        });
 
    }
    catch (err) {
 
        console.error(err);
        res.status(500).json({ errore: "Errore del server" });
 
    }
 
});





// proteggo route successive
router.use(requireAuth())



// LOGOUT

router.post("/logout", (req, res) => {
 
    req.session.destroy(err => {
 
        if (err) {
            return res.status(500).json(err);
        }
 
        res.json({
            success: true
        });
 
    });
 
});





// GET UTENTE CORRENTE (ME)

router.get("/me", async (req, res) => {
    try {
        // 1. Controllo se l'utente ha una sessione attiva
        if (!req.session.user) {
            return res.status(401).json({
                authenticated: false
            });
        }

        const idUtente = req.session.user.id;

        // 2. Interrogo la tabella usando i nomi corretti del dump SQL
        const [permessi] = await db.query(
            `
            SELECT id_ruolo, id_materia
            FROM permessi_ruoli_utenti
            WHERE id_utente = ?
            `,
            [idUtente]
        );

        // Valori di default per utenti con id_ruolo = 1 (non presenti nella tabella)
        let ruolo = "USER";
        let corsi = [];

        if (permessi.length > 0) {
            // Estraiamo l'id_ruolo dal primo record trovato
            const idRuolo = permessi[0].id_ruolo;

            if (idRuolo === 3) {
                ruolo = "SUPERUSER";
                // Essendo SUPERUSER, id_materia è NULL nel DB, quindi corsi rimane un array vuoto
            } 
            else if (idRuolo === 2) {
                ruolo = "MANAGER";

                // Mappiamo tutti gli id_materia associati all'utente (escludendo i null per sicurezza)
                const idsMaterie = permessi
                    .map(p => p.id_materia)
                    .filter(id => id !== null);

                if (idsMaterie.length > 0) {
                    // Recuperiamo id e nome della materia dalla tabella 'materie'
                    const [resultMaterie] = await db.query(
                        `
                        SELECT id, nome_materia AS nome
                        FROM materie
                        WHERE id IN (?)
                        `,
                        [idsMaterie]
                    );

                    corsi = resultMaterie;
                }
            }
        }

        // 3. Invio della risposta al frontend
        res.json({
            authenticated: true,
            user: {
                ...req.session.user,
                ruolo,
                corsi
            }
        });

    } catch (err) {
        console.error(err);
        res.status(500).json(err);
    }
});





// GET STATISTICHE GENERALI UTENTE (NUMERO ESERCITAZIONI, SIMULAZIONI E PUNTI)

router.get("/stat_utente", async (req, res) => {
    try {
        // 1. Controllo se l'utente ha una sessione attiva
        if (!req.session.user) {
            return res.status(401).json({
                authenticated: false
            });
        }

        const idUtente = req.session.user.id;

        // NUMERO ESERCITAZIONI
        const [numero_esercitazioni] = await db.query(
            `
            SELECT COUNT(esercitazioni.id) AS numero_esercitazioni FROM esercitazioni, utenti WHERE utenti.id = esercitazioni.id_utente AND utenti.id = ? AND esercitazioni.tipo = "ESERCITAZIONE"
            `,
            [idUtente]
        );


        // NUMERO SIMULAZIONI
        const [numero_simulazioni] = await db.query(
            `
            SELECT COUNT(esercitazioni.id) AS numero_simulazioni FROM esercitazioni, utenti WHERE utenti.id = esercitazioni.id_utente AND utenti.id = ? AND esercitazioni.tipo = "ESAME"
            `,
            [idUtente]
        );


        // DATA ULTIMA ESERCITAZIONE
        const [data_ora_ultima_esercitazione] = await db.query(
    `
    SELECT data_ora_inizio 
    FROM esercitazioni 
    WHERE id_utente = ? AND tipo = 'ESERCITAZIONE'
    ORDER BY data_ora_inizio DESC 
    LIMIT 1
    `,
    [idUtente]
);

        // DATA ULTIMA SIMULAZIONE
        const [data_ora_ultima_simulazione] = await db.query(
    `
    SELECT data_ora_inizio 
    FROM esercitazioni 
    WHERE id_utente = ? AND tipo = 'ESAME'
    ORDER BY data_ora_inizio DESC 
    LIMIT 1
    `,
    [idUtente]
);


        //#region SALDO PUNTI

        // 1. Recuperiamo tutto lo storico delle operazioni per l'utente specifico
const [storico] = await db.query(
    `
    SELECT id, tipo, denominazione_evento, punti, data_ora_operazione 
    FROM storico_punti 
    WHERE id_utente = ?
    ORDER BY data_ora_operazione DESC
    `,
    [idUtente]
);

// 2. Recuperiamo il saldo calcolando la differenza tra AGGIUNTA e RIMOZIONE direttamente dal DB
const [[{ saldo }]] = await db.query(
    `
    SELECT SUM(
        CASE 
            WHEN tipo = 'AGGIUNTA' THEN punti 
            WHEN tipo = 'RIMOZIONE' THEN -punti 
            ELSE 0 
        END
    ) AS saldo 
    FROM storico_punti 
    WHERE id_utente = ?
    `,
    [idUtente]
);

// 3. Componiamo l'oggetto finale richiesto (gestendo il caso in cui il saldo sia NULL se non ci sono record)
const risultato_punti = {
    saldo: saldo || 0,
    storico: storico
};

        //#endregion

        // CALCOLO POSIZIONE IN CLASSIFICA
        const [[{ posizione_classifica }]] = await db.query(
            `
            WITH SaldiUtenti AS (
                SELECT 
                    id_utente,
                    SUM(
                        CASE 
                            WHEN tipo = 'AGGIUNTA' THEN punti 
                            WHEN tipo = 'RIMOZIONE' THEN -punti 
                            ELSE 0 
                        END
                    ) AS saldo_totale
                FROM storico_punti
                GROUP BY id_utente
            )
            SELECT COUNT(*) + 1 AS posizione_classifica
            FROM SaldiUtenti
            WHERE saldo_totale > ?
            `,
            [saldo || 0]
        );

        
        res.json({
                posizione_classifica: posizione_classifica,
                numero_esercitazioni: numero_esercitazioni[0].numero_esercitazioni,
                numero_simulazioni: numero_simulazioni[0].numero_simulazioni,
                data_ora_ultima_esercitazione: data_ora_ultima_esercitazione[0].data_ora_inizio,
                data_ora_ultima_simulazione: data_ora_ultima_simulazione[0].data_ora_inizio,
                punti: risultato_punti
        });

    } catch (err) {
        console.error(err);
        res.status(500).json(err);
    }
});







// GET STATISTICHE MATERIA UTENTE (NUMERO ESERCITAZIONI, SIMULAZIONI E PUNTI)

router.get("/stat_utente/:idMateria", async (req, res) => {
    try {
        // Controllo se l'utente ha una sessione attiva
        if (!req.session.user) {
            return res.status(401).json({
                authenticated: false
            });
        }

        const idUtente = req.session.user.id;
        const idMateria = req.params.idMateria;

        // NUMERO ESERCITAZIONI
        const [numero_esercitazioni] = await db.query(
            `
            SELECT COUNT(esercitazioni.id) AS numero_esercitazioni FROM esercitazioni, utenti WHERE utenti.id = esercitazioni.id_utente AND utenti.id = ? AND esercitazioni.tipo = "ESERCITAZIONE" AND esercitazioni.id_materia = ?
            `,
            [idUtente, idMateria]
        );


        // NUMERO SIMULAZIONI
        const [numero_simulazioni] = await db.query(
            `
            SELECT COUNT(esercitazioni.id) AS numero_simulazioni FROM esercitazioni, utenti WHERE utenti.id = esercitazioni.id_utente AND utenti.id = ? AND esercitazioni.tipo = "ESAME" AND esercitazioni.id_materia = ?
            `,
            [idUtente, idMateria]
        );



        // DATA ULTIMA ESERCITAZIONE
        const [data_ora_ultima_esercitazione] = await db.query(
    `
    SELECT data_ora_inizio 
    FROM esercitazioni 
    WHERE id_utente = ? AND id_materia = ? AND tipo = 'ESERCITAZIONE'
    ORDER BY data_ora_inizio DESC 
    LIMIT 1
    `,
    [idUtente, idMateria]
);

        // DATA ULTIMA SIMULAZIONE
        const [data_ora_ultima_simulazione] = await db.query(
    `
    SELECT data_ora_inizio 
    FROM esercitazioni 
    WHERE id_utente = ? AND id_materia = ? AND tipo = 'ESAME'
    ORDER BY data_ora_inizio DESC 
    LIMIT 1
    `,
    [idUtente, idMateria]
);


        //#region SALDO PUNTI

        // 1. Recuperiamo tutto lo storico delle operazioni per l'utente specifico
const [storico] = await db.query(
    `
    SELECT id, tipo, denominazione_evento, punti, data_ora_operazione 
    FROM storico_punti 
    WHERE id_utente = ?
    AND id_materia = ?
    ORDER BY data_ora_operazione DESC
    `,
    [idUtente, idMateria]
);

// 2. Recuperiamo il saldo calcolando la differenza tra AGGIUNTA e RIMOZIONE direttamente dal DB
const [[{ saldo }]] = await db.query(
    `
    SELECT SUM(
        CASE 
            WHEN tipo = 'AGGIUNTA' THEN punti 
            WHEN tipo = 'RIMOZIONE' THEN -punti 
            ELSE 0 
        END
    ) AS saldo 
    FROM storico_punti 
    WHERE id_utente = ?
    AND id_materia = ?
    `,
    [idUtente, idMateria]
);

// 3. Componiamo l'oggetto finale richiesto (gestendo il caso in cui il saldo sia NULL se non ci sono record)
const risultato_punti = {
    saldo: saldo || 0,
    storico: storico
};

        //#endregion

        // CALCOLO POSIZIONE IN CLASSIFICA PER SPECIFICA MATERIA
        const [[{ posizione_classifica }]] = await db.query(
            `
            WITH SaldiUtenti AS (
                SELECT 
                    id_utente,
                    SUM(
                        CASE 
                            WHEN tipo = 'AGGIUNTA' THEN punti 
                            WHEN tipo = 'RIMOZIONE' THEN -punti 
                            ELSE 0 
                        END
                    ) AS saldo_totale
                FROM storico_punti
                WHERE id_materia = ?
                GROUP BY id_utente
            )
            SELECT COUNT(*) + 1 AS posizione_classifica
            FROM SaldiUtenti
            WHERE saldo_totale > ?
            `,
            [idMateria, saldo || 0]
        );

        
        res.json({
                posizione_classifica: posizione_classifica,
                numero_esercitazioni: numero_esercitazioni[0].numero_esercitazioni,
                numero_simulazioni: numero_simulazioni[0].numero_simulazioni,
                data_ora_ultima_esercitazione: data_ora_ultima_esercitazione[0].data_ora_inizio,
                data_ora_ultima_simulazione: data_ora_ultima_simulazione[0].data_ora_inizio,
                punti: risultato_punti
        });

    } catch (err) {
        console.error(err);
        res.status(500).json(err);
    }
});





// get utenti

router.get("/", async (req, res) => {
    try {
        const [results] = await db.query(
            "SELECT id, nome, cognome, email FROM utenti"
        );
        res.json(results);
    } catch (error) {
        console.error("Errore del database:", error);
        res.status(500).json({ errore: "Impossibile recuperare gli utenti" });
    }
});














// export del router
module.exports = router;
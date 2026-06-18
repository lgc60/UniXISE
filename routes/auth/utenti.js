const express = require("express");
const router = express.Router();
const db = require("../../conn/db");
const bcrypt = require("bcrypt");



function requireAuth(req, res, next) {

    if (!req.session.user) {
        return res.status(401).json({
            errore: "Non autenticato"
        });
    }

    next();

}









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
router.use(requireAuth)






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
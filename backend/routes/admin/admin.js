/**
 * admin.js
 * Montare in app.js con:  app.use('/api/admin', require('./routes/admin'))
 * Tutte le route sono protette: solo utenti con ruolo SUPERUSER (id_ruolo = 3).
 */

const express = require("express");
const router = express.Router();
const db = require("../../conn/db");

const { requireAuth } = require("../middleware/authorization");

// ─────────────────────────────────────────────────────────────────────────────
// MIDDLEWARE — Solo SUPERUSER
// ─────────────────────────────────────────────────────────────────────────────
async function onlySuperuser(req, res, next) {
  try {
    const [rows] = await db.query(
      "SELECT id FROM permessi_ruoli_utenti WHERE id_utente = ? AND id_ruolo = 3",
      [req.session.user.id]
    );
    if (!rows.length) return res.status(403).json({ error: "Accesso riservato ai superutenti." });
    next();
  } catch (err) {
    console.error("onlySuperuser:", err);
    res.status(500).json({ error: "Errore interno." });
  }
}

router.use(requireAuth(), onlySuperuser);


// ─────────────────────────────────────────────────────────────────────────────
// STATISTICHE GENERALI
// ─────────────────────────────────────────────────────────────────────────────

// GET /api/admin/stats
router.get("/stats", async (req, res) => {
  try {
    const [[{ totale_utenti }]]       = await db.query("SELECT COUNT(*) AS totale_utenti FROM utenti");
    const [[{ totale_corsi }]]        = await db.query("SELECT COUNT(*) AS totale_corsi FROM materie");
    const [[{ totale_esercizi }]]     = await db.query("SELECT COUNT(*) AS totale_esercizi FROM esercizi");
    const [[{ totale_esercitazioni }]]= await db.query("SELECT COUNT(*) AS totale_esercitazioni FROM esercitazioni WHERE tipo = 'ESERCITAZIONE'");
    const [[{ totale_simulazioni }]]  = await db.query("SELECT COUNT(*) AS totale_simulazioni  FROM esercitazioni WHERE tipo = 'ESAME'");
    const [[{ punti_distribuiti }]]   = await db.query("SELECT COALESCE(SUM(punti), 0) AS punti_distribuiti FROM storico_punti WHERE tipo = 'AGGIUNTA'");
    const [[{ totale_immagini }]]     = await db.query("SELECT COUNT(*) AS totale_immagini FROM immagini_uploads");
    const [[{ immagini_inutilizzate }]] = await db.query(
      "SELECT COUNT(*) AS immagini_inutilizzate FROM immagini_uploads iu WHERE NOT EXISTS (SELECT 1 FROM immagini_esercizi ie WHERE ie.id_immagine = iu.id)"
    );

    // Ultime 8 operazioni punti (per la dashboard)
    const [attivita_recente] = await db.query(`
      SELECT sp.id, sp.tipo, sp.denominazione_evento, sp.punti, sp.data_ora_operazione,
             u.nome, u.cognome, m.nome_materia
      FROM storico_punti sp
      JOIN utenti u ON u.id = sp.id_utente
      LEFT JOIN materie m ON m.id = sp.id_materia
      ORDER BY sp.data_ora_operazione DESC
      LIMIT 8
    `);

    res.json({ totale_utenti, totale_corsi, totale_esercizi, totale_esercitazioni, totale_simulazioni, punti_distribuiti, totale_immagini, immagini_inutilizzate, attivita_recente });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Errore server." });
  }
});


// ─────────────────────────────────────────────────────────────────────────────
// UTENTI
// ─────────────────────────────────────────────────────────────────────────────

// GET /api/admin/utenti  — lista completa con saldo punti e permessi
router.get("/utenti", async (req, res) => {
  try {
    const [utenti] = await db.query(`
      SELECT
        u.id, u.nome, u.cognome, u.email, u.data_registrazione,
        COALESCE(
          SUM(CASE WHEN sp.tipo = 'AGGIUNTA'  THEN sp.punti ELSE 0 END) -
          SUM(CASE WHEN sp.tipo = 'RIMOZIONE' THEN sp.punti ELSE 0 END), 0
        ) AS punti_saldo,
        (SELECT COUNT(*) FROM esercitazioni WHERE id_utente = u.id AND tipo = 'ESERCITAZIONE') AS num_esercitazioni,
        (SELECT COUNT(*) FROM esercitazioni WHERE id_utente = u.id AND tipo = 'ESAME')         AS num_simulazioni
      FROM utenti u
      LEFT JOIN storico_punti sp ON sp.id_utente = u.id
      GROUP BY u.id
      ORDER BY u.cognome, u.nome
    `);

    const [permessi] = await db.query(`
      SELECT pru.id, pru.id_utente, pru.id_ruolo, pru.id_materia,
             r.nome_ruolo, m.nome_materia
      FROM permessi_ruoli_utenti pru
      JOIN ruoli r ON r.id = pru.id_ruolo
      LEFT JOIN materie m ON m.id = pru.id_materia
    `);

    res.json(utenti.map(u => ({
      ...u,
      permessi: permessi.filter(p => p.id_utente === u.id),
    })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Errore server." });
  }
});

// GET /api/admin/utenti/:id/storico  — storico punti di un utente
router.get("/utenti/:id/storico", async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT sp.*, m.nome_materia
      FROM storico_punti sp
      LEFT JOIN materie m ON m.id = sp.id_materia
      WHERE sp.id_utente = ?
      ORDER BY sp.data_ora_operazione DESC
    `, [req.params.id]);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Errore server." });
  }
});

// POST /api/admin/utenti/:id/punti  — assegna/rimuovi punti
router.post("/utenti/:id/punti", async (req, res) => {
  const { tipo, denominazione_evento, punti, id_materia } = req.body;

  if (!["AGGIUNTA", "RIMOZIONE"].includes(tipo))
    return res.status(400).json({ error: "Tipo non valido." });
  if (!denominazione_evento?.trim())
    return res.status(400).json({ error: "La descrizione dell'evento è obbligatoria." });
  if (!punti || Number(punti) <= 0)
    return res.status(400).json({ error: "I punti devono essere un numero positivo." });

  try {
    await db.query(
      "INSERT INTO storico_punti (id_utente, id_materia, tipo, denominazione_evento, punti, data_ora_operazione) VALUES (?, ?, ?, ?, ?, NOW())",
      [req.params.id, id_materia || null, tipo, denominazione_evento.trim(), Number(punti)]
    );
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Errore server." });
  }
});


// ─────────────────────────────────────────────────────────────────────────────
// CORSI
// ─────────────────────────────────────────────────────────────────────────────

// GET /api/admin/corsi  — lista con stats e manager
router.get("/corsi", async (req, res) => {
  try {
    const [corsi] = await db.query(`
      SELECT m.*,
        COUNT(DISTINCT e.id) AS num_esercizi,
        COUNT(DISTINCT t.id) AS num_tag
      FROM materie m
      LEFT JOIN esercizi e ON e.id_materia = m.id
      LEFT JOIN tag t      ON t.id_materia = m.id
      GROUP BY m.id
      ORDER BY m.nome_materia
    `);

    const [managers] = await db.query(`
      SELECT pru.id AS permesso_id, pru.id_materia, pru.id_utente,
             u.nome, u.cognome, u.email
      FROM permessi_ruoli_utenti pru
      JOIN utenti u ON u.id = pru.id_utente
      WHERE pru.id_ruolo = 2
    `);

    res.json(corsi.map(c => ({
      ...c,
      managers: managers.filter(m => m.id_materia === c.id),
    })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Errore server." });
  }
});

// POST /api/admin/corsi  — crea corso
router.post("/corsi", async (req, res) => {
  const { nome_materia, descrizione, max_esercizi_esercitazione = 10, max_esercizi_esame = 20, minuti_per_es_simulazione = 15, unipi_restricted = 0 } = req.body;
  if (!nome_materia?.trim()) return res.status(400).json({ error: "Nome corso obbligatorio." });

  try {
    const [result] = await db.query(
      "INSERT INTO materie (nome_materia, descrizione, max_esercizi_esercitazione, max_esercizi_esame, minuti_per_es_simulazione, unipi_restricted) VALUES (?, ?, ?, ?, ?, ?)",
      [nome_materia.trim(), descrizione?.trim() || null, Number(max_esercizi_esercitazione), Number(max_esercizi_esame), Number(minuti_per_es_simulazione), unipi_restricted || 0]
    );
    res.json({ id: result.insertId, success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Errore server." });
  }
});

// PUT /api/admin/corsi/:id  — modifica corso
router.put("/corsi/:id", async (req, res) => {
  const { nome_materia, descrizione, max_esercizi_esercitazione, max_esercizi_esame, minuti_per_es_simulazione, unipi_restricted = 0 } = req.body;
  if (!nome_materia?.trim()) return res.status(400).json({ error: "Nome corso obbligatorio." });

  try {
    await db.query(
      "UPDATE materie SET nome_materia = ?, descrizione = ?, max_esercizi_esercitazione = ?, max_esercizi_esame = ?, minuti_per_es_simulazione = ?, unipi_restricted = ? WHERE id = ?",
      [nome_materia.trim(), descrizione?.trim() || null, Number(max_esercizi_esercitazione), Number(max_esercizi_esame), Number(minuti_per_es_simulazione), unipi_restricted || 0, req.params.id]
    );
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Errore server." });
  }
});

// DELETE /api/admin/corsi/:id  — elimina corso
// ATTENZIONE: la eliminazione cascata dipende dai constraint FK del DB.
// Se non ci sono CASCADE su esercizi, tag, ecc., aggiungere DELETE manuali.
router.delete("/corsi/:id", async (req, res) => {
  try {
    await db.query("DELETE FROM materie WHERE id = ?", [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Errore server. Potrebbero esserci dati collegati al corso." });
  }
});

// POST /api/admin/corsi/:id/manager  — assegna manager a un corso
router.post("/corsi/:id/manager", async (req, res) => {
  const { id_utente } = req.body;
  if (!id_utente) return res.status(400).json({ error: "Utente obbligatorio." });

  try {
    const [existing] = await db.query(
      "SELECT id FROM permessi_ruoli_utenti WHERE id_utente = ? AND id_ruolo = 2 AND id_materia = ?",
      [id_utente, req.params.id]
    );
    if (existing.length) return res.status(400).json({ error: "Utente già manager di questo corso." });

    const [result] = await db.query(
      "INSERT INTO permessi_ruoli_utenti (id_utente, id_ruolo, id_materia) VALUES (?, 2, ?)",
      [id_utente, req.params.id]
    );
    res.json({ id: result.insertId, success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Errore server." });
  }
});


// ─────────────────────────────────────────────────────────────────────────────
// PERMESSI / RUOLI GLOBALI
// ─────────────────────────────────────────────────────────────────────────────

// GET /api/admin/permessi  — tutti i permessi con info utente/ruolo/corso
router.get("/permessi", async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT pru.id, pru.id_utente, pru.id_ruolo, pru.id_materia,
             u.nome, u.cognome, u.email,
             r.nome_ruolo, m.nome_materia
      FROM permessi_ruoli_utenti pru
      JOIN utenti u ON u.id = pru.id_utente
      JOIN ruoli r  ON r.id = pru.id_ruolo
      LEFT JOIN materie m ON m.id = pru.id_materia
      ORDER BY r.id DESC, u.cognome, u.nome
    `);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Errore server." });
  }
});

// POST /api/admin/permessi  — assegna un ruolo (es. SUPERUSER) a un utente
router.post("/permessi", async (req, res) => {
  const { id_utente, id_ruolo, id_materia } = req.body;
  if (!id_utente || !id_ruolo) return res.status(400).json({ error: "Utente e ruolo obbligatori." });

  try {
    const [existing] = await db.query(
      `SELECT id FROM permessi_ruoli_utenti
       WHERE id_utente = ? AND id_ruolo = ?
         AND (id_materia = ? OR (id_materia IS NULL AND ? IS NULL))`,
      [id_utente, id_ruolo, id_materia || null, id_materia || null]
    );
    if (existing.length) return res.status(400).json({ error: "Permesso già assegnato." });

    const [result] = await db.query(
      "INSERT INTO permessi_ruoli_utenti (id_utente, id_ruolo, id_materia) VALUES (?, ?, ?)",
      [id_utente, id_ruolo, id_materia || null]
    );
    res.json({ id: result.insertId, success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Errore server." });
  }
});

// DELETE /api/admin/permessi/:id  — revoca permesso (manager o superuser)
router.delete("/permessi/:id", async (req, res) => {
  try {
    await db.query("DELETE FROM permessi_ruoli_utenti WHERE id = ?", [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Errore server." });
  }
});


module.exports = router;

/**
 * course_manage.js
 * Montare in app.js con:  app.use('/api/manager', require('./routes/course_manage'))
 */

const express = require("express");
const router = express.Router();
const db = require("../../conn/db");

const { requireAuth } = require("../middleware/authorization");
const immagini = require("../../services/immagini");

// ─────────────────────────────────────────────────────────────────────────────
// MIDDLEWARE: verifica che l'utente sia SUPERUSER (ruolo 3) oppure
//             MANAGER (ruolo 2) della materia indicata in req.params.id
// ─────────────────────────────────────────────────────────────────────────────
async function checkManagerAccess(req, res, next) {
  const userId    = req.session.user.id;
  const materiaId = req.params.id;

  try {
    // Superuser: nessun vincolo di materia
    const [su] = await db.query(
      'SELECT id FROM permessi_ruoli_utenti WHERE id_utente = ? AND id_ruolo = 3',
      [userId]
    );
    if (su.length > 0) return next();

    // Manager: vincolo di materia
    const [mg] = await db.query(
      'SELECT id FROM permessi_ruoli_utenti WHERE id_utente = ? AND id_ruolo = 2 AND id_materia = ?',
      [userId, materiaId]
    );
    if (mg.length > 0) return next();

    return res.status(403).json({ error: 'Accesso non autorizzato.' });
  } catch (err) {
    console.error('checkManagerAccess:', err);
    return res.status(500).json({ error: 'Errore interno.' });
  }
}

// Stessa logica ma senza req.params.id — usata nelle route /tag/:id e /esercizi/:id
// dove la materia va ricavata dal record stesso.
async function checkAccessByMateria(userId, materiaId, res) {
  const [su] = await db.query(
    'SELECT id FROM permessi_ruoli_utenti WHERE id_utente = ? AND id_ruolo = 3', [userId]
  );
  if (su.length > 0) return true;

  const [mg] = await db.query(
    'SELECT id FROM permessi_ruoli_utenti WHERE id_utente = ? AND id_ruolo = 2 AND id_materia = ?',
    [userId, materiaId]
  );
  if (mg.length > 0) return true;

  res.status(403).json({ error: 'Accesso non autorizzato.' });
  return false;
}


// ─────────────────────────────────────────────────────────────────────────────
// 1. MATERIA
// ─────────────────────────────────────────────────────────────────────────────

// GET /api/manager/materia/:id
router.get('/materia/:id', requireAuth(), checkManagerAccess, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM materie WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Materia non trovata.' });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server.' });
  }
});


// ─────────────────────────────────────────────────────────────────────────────
// 2. ESERCIZI
// ─────────────────────────────────────────────────────────────────────────────

// GET /api/manager/materia/:id/esercizi
// Ritorna tutti gli esercizi con i relativi tag (aggregati)
router.get('/materia/:id/esercizi', requireAuth(), checkManagerAccess, async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        e.*,
        td.nome_tipo,
        GROUP_CONCAT(t.nome_tag  ORDER BY t.nome_tag SEPARATOR '|||') AS tag_nomi,
        GROUP_CONCAT(t.id        ORDER BY t.nome_tag SEPARATOR ',')   AS tag_ids
      FROM esercizi e
      JOIN tipi_domanda td ON e.id_tipo_domanda = td.id
      LEFT JOIN esercizi_tag et ON e.id = et.id_esercizio
      LEFT JOIN tag t           ON et.id_tag = t.id
      WHERE e.id_materia = ?
        AND e.id_esercizio_padre IS NULL
      GROUP BY e.id
      ORDER BY e.data_creazione DESC
    `, [req.params.id]);

    res.json(rows.map(e => ({
      ...e,
      tag_nomi: e.tag_nomi ? e.tag_nomi.split('|||') : [],
      tag_ids:  e.tag_ids  ? e.tag_ids.split(',').map(Number) : [],
    })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server.' });
  }
});


// GET /api/manager/esercizi/:id
// Dettaglio completo di un singolo esercizio (opzioni + test case + tag)
router.get('/esercizi/:id', requireAuth(), async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM esercizi WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Esercizio non trovato.' });
    const esercizio = rows[0];

    const ok = await checkAccessByMateria(req.session.user.id, esercizio.id_materia, res);
    if (!ok) return;

    const [opzioni]   = await db.query('SELECT * FROM opzioni_risposta WHERE id_esercizio = ? ORDER BY id', [req.params.id]);
    const [testCases] = await db.query('SELECT * FROM test_case WHERE id_esercizio = ? ORDER BY id',       [req.params.id]);
    const [tagRows]   = await db.query('SELECT id_tag FROM esercizi_tag WHERE id_esercizio = ?',           [req.params.id]);
    const [figli]     = await db.query('SELECT * FROM esercizi WHERE id_esercizio_padre = ? ORDER BY ordine_nel_gruppo', [req.params.id]);

    for (const figlio of figli) {
      const [figlioOpzioni] = await db.query('SELECT * FROM opzioni_risposta WHERE id_esercizio = ? ORDER BY id', [figlio.id]);
      figlio.opzioni = figlioOpzioni;
    }

    res.json({
      ...esercizio,
      opzioni,
      test_case: testCases,
      tag_ids: tagRows.map(r => r.id_tag),
      figli,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server.' });
  }
});


// POST /api/manager/materia/:id/esercizi
// Crea un nuovo esercizio (con opzioni/test case/tag in transazione)
router.post('/materia/:id/esercizi', requireAuth(), checkManagerAccess, async (req, res) => {
  const {
    titolo, testo, tipo = 'PUBBLICO', lang, evaluate_complexity,
    id_tipo_domanda,
    tag_ids = [], nuovo_tag,
    opzioni = [], test_case: testCases = [],
    figli = [], modalita_punteggio = null,
  } = req.body;

  if (!titolo?.trim())       return res.status(400).json({ error: 'Il titolo è obbligatorio.' });
  if (!testo?.trim())        return res.status(400).json({ error: 'Il testo è obbligatorio.' });
  if (!id_tipo_domanda)      return res.status(400).json({ error: 'Il tipo domanda è obbligatorio.' });
  if (!tag_ids.length && !nuovo_tag?.trim())
    return res.status(400).json({ error: 'Seleziona almeno un tag o creane uno nuovo.' });


  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // Inserisce l'esercizio
    const [result] = await conn.query(
      `INSERT INTO esercizi
         (titolo, testo, tipo, lang, id_materia, id_autore, id_tipo_domanda, evaluate_complexity)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [titolo.trim(), testo.trim(), tipo, lang || null, req.params.id, req.session.user.id, id_tipo_domanda, evaluate_complexity]
    );
    const esercizioId = result.insertId;

    // Collegamenti alle immagini presenti nel testo (<img src="image:ID">)
    const immaginiMancanti = await immagini.sincronizzaImmaginiEsercizio(conn, esercizioId, testo);

    // Gestione tag: eventuale creazione nuovo
    let allTagIds = [...tag_ids];
    let nuovoTagId = null;
    if (nuovo_tag?.trim()) {
      const [existing] = await conn.query(
        'SELECT id FROM tag WHERE nome_tag = ? AND id_materia = ?',
        [nuovo_tag.trim(), req.params.id]
      );
      if (existing.length) {
        allTagIds.push(existing[0].id);
      } else {
        const [tr] = await conn.query(
          'INSERT INTO tag (nome_tag, id_materia, tipo) VALUES (?, ?, ?)',
          [nuovo_tag.trim(), req.params.id, tipo]
        );
        nuovoTagId = tr.insertId;
        allTagIds.push(nuovoTagId);
      }
    }
    for (const tagId of allTagIds) {
      await conn.query('INSERT INTO esercizi_tag (id_esercizio, id_tag) VALUES (?, ?)', [esercizioId, tagId]);
    }

    // Opzioni risposta (tipi 2, 3, 5, 7)
    for (const op of opzioni.filter(o => o.testo_opzione?.trim())) {
      await conn.query(
        'INSERT INTO opzioni_risposta (id_esercizio, testo_opzione, corretta) VALUES (?, ?, ?)',
        [esercizioId, op.testo_opzione.trim(), op.corretta ? 1 : 0]
      );
    }

    // Test case (tipo 1 - CODICE)
    for (const tc of testCases.filter(t => t.codice_test?.trim())) {
      await conn.query(
        'INSERT INTO test_case (id_esercizio, nome_test, codice_test, visibile) VALUES (?, ?, ?, ?)',
        [esercizioId, tc.nome_test?.trim() || '', tc.codice_test.trim(), tc.visibile ? 1 : 0]
      );
    }

    // Sotto-domande (esercizio composito)
    if (figli.length) {
      if (!['TUTTO_O_NIENTE', 'PROPORZIONALE'].includes(modalita_punteggio)) {
        throw new Error("modalita_punteggio obbligatoria per esercizi compositi.");
      }
      await conn.query('UPDATE esercizi SET modalita_punteggio = ? WHERE id = ?', [modalita_punteggio, esercizioId]);

      let ordine = 1;
      for (const figlio of figli) {
        const [figlioResult] = await conn.query(
          `INSERT INTO esercizi
             (titolo, testo, tipo, lang, id_materia, id_autore, id_tipo_domanda, evaluate_complexity, id_esercizio_padre, ordine_nel_gruppo)
           VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
          [figlio.titolo?.trim() || titolo.trim(), figlio.testo.trim(), tipo, figlio.lang || null, req.params.id, req.session.user.id, figlio.id_tipo_domanda, esercizioId, ordine++]
        );
        const figlioId = figlioResult.insertId;
        immaginiMancanti.push(...await immagini.sincronizzaImmaginiEsercizio(conn, figlioId, figlio.testo));
        for (const op of (figlio.opzioni || []).filter(o => o.testo_opzione?.trim())) {
          await conn.query(
            'INSERT INTO opzioni_risposta (id_esercizio, testo_opzione, corretta) VALUES (?, ?, ?)',
            [figlioId, op.testo_opzione.trim(), op.corretta ? 1 : 0]
          );
        }
      }
    }

    await conn.commit();
    res.json({ id: esercizioId, nuovo_tag_id: nuovoTagId, immagini_mancanti: [...new Set(immaginiMancanti)] });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ error: 'Errore server.' });
  } finally {
    conn.release();
  }
});


// Allinea le opzioni di un esercizio a quelle ricevute, mantenendo gli id esistenti:
// le risposte degli studenti contengono l'id dell'opzione scelta.
async function sincronizzaOpzioni(conn, idEsercizio, opzioni) {
  const [rows] = await conn.query('SELECT id FROM opzioni_risposta WHERE id_esercizio = ?', [idEsercizio]);
  const daEliminare = new Set(rows.map(r => r.id));
  for (const op of (opzioni || []).filter(o => o.testo_opzione?.trim())) {
    const valori = [op.testo_opzione.trim(), op.corretta ? 1 : 0];
    if (daEliminare.delete(Number(op.id))) {
      await conn.query('UPDATE opzioni_risposta SET testo_opzione = ?, corretta = ? WHERE id = ?', [...valori, op.id]);
    } else {
      await conn.query('INSERT INTO opzioni_risposta (testo_opzione, corretta, id_esercizio) VALUES (?, ?, ?)', [...valori, idEsercizio]);
    }
  }
  if (daEliminare.size) await conn.query('DELETE FROM opzioni_risposta WHERE id IN (?)', [[...daEliminare]]);
}


// PUT /api/manager/esercizi/:id
// Aggiorna un esercizio esistente (rimpiazza test case e tag; opzioni e
// sotto-domande mantengono il proprio id, a cui sono legate le risposte date)
router.put('/esercizi/:id', requireAuth(), async (req, res) => {
  const {
    titolo, testo, tipo = 'PUBBLICO', lang, evaluate_complexity,
    tag_ids = [], nuovo_tag,
    opzioni = [], test_case: testCases = [],
    figli = [], modalita_punteggio = null,
  } = req.body;

  if (!titolo?.trim()) return res.status(400).json({ error: 'Il titolo è obbligatorio.' });
  if (!testo?.trim())  return res.status(400).json({ error: 'Il testo è obbligatorio.' });
  if (!tag_ids.length && !nuovo_tag?.trim())
    return res.status(400).json({ error: 'Seleziona almeno un tag o creane uno nuovo.' });

  const conn = await db.getConnection();
  try {
    const [existing] = await conn.query('SELECT id, id_materia FROM esercizi WHERE id = ?', [req.params.id]);
    if (!existing.length) return res.status(404).json({ error: 'Esercizio non trovato.' });

    const ok = await checkAccessByMateria(req.session.user.id, existing[0].id_materia, res);
    if (!ok) { conn.release(); return; }

    await conn.beginTransaction();

    await conn.query(
      'UPDATE esercizi SET titolo = ?, testo = ?, tipo = ?, lang = ?, evaluate_complexity = COALESCE(?, evaluate_complexity) WHERE id = ?',
      [titolo.trim(), testo.trim(), tipo, lang || null, evaluate_complexity == null ? null : (evaluate_complexity ? 1 : 0), req.params.id]
    );

    // Collegamenti alle immagini presenti nel testo (<img src="image:ID">)
    const immaginiMancanti = await immagini.sincronizzaImmaginiEsercizio(conn, req.params.id, testo);

    // Tag
    await conn.query('DELETE FROM esercizi_tag WHERE id_esercizio = ?', [req.params.id]);
    let allTagIds = [...tag_ids];
    if (nuovo_tag?.trim()) {
      const [ex] = await conn.query(
        'SELECT id FROM tag WHERE nome_tag = ? AND id_materia = ?',
        [nuovo_tag.trim(), existing[0].id_materia]
      );
      if (ex.length) {
        allTagIds.push(ex[0].id);
      } else {
        const [tr] = await conn.query(
          'INSERT INTO tag (nome_tag, id_materia, tipo) VALUES (?, ?, ?)',
          [nuovo_tag.trim(), existing[0].id_materia, tipo]
        );
        allTagIds.push(tr.insertId);
      }
    }
    for (const tagId of allTagIds) {
      await conn.query('INSERT INTO esercizi_tag (id_esercizio, id_tag) VALUES (?, ?)', [req.params.id, tagId]);
    }

    await sincronizzaOpzioni(conn, req.params.id, opzioni);

    // Test case (rimpiazza; CASCADE non copre questo caso perché non stiamo eliminando l'esercizio)
    await conn.query('DELETE FROM test_case WHERE id_esercizio = ?', [req.params.id]);
    for (const tc of testCases.filter(t => t.codice_test?.trim())) {
      await conn.query(
        'INSERT INTO test_case (id_esercizio, nome_test, codice_test, visibile) VALUES (?, ?, ?, ?)',
        [req.params.id, tc.nome_test?.trim() || '', tc.codice_test.trim(), tc.visibile ? 1 : 0]
      );
    }

    // Sotto-domande: aggiorna quelle esistenti, aggiunge le nuove, elimina quelle tolte
    // (eliminare una sotto-domanda elimina a cascata anche le risposte degli studenti)
    if (figli.length) {
      if (!['TUTTO_O_NIENTE', 'PROPORZIONALE'].includes(modalita_punteggio)) {
        throw new Error("modalita_punteggio obbligatoria per esercizi compositi.");
      }
      await conn.query('UPDATE esercizi SET modalita_punteggio = ? WHERE id = ?', [modalita_punteggio, req.params.id]);
      // immagini_esercizi non ha ON DELETE CASCADE: i collegamenti si tolgono qui e si ricreano sotto
      await immagini.scollegaImmaginiEsercizio(conn, req.params.id, true);
      const [vecchi] = await conn.query('SELECT id FROM esercizi WHERE id_esercizio_padre = ?', [req.params.id]);
      const daEliminare = new Set(vecchi.map(v => v.id));

      let ordine = 1;
      for (const figlio of figli) {
        const valori = [figlio.titolo?.trim() || titolo.trim(), figlio.testo.trim(), tipo, figlio.lang || null, figlio.id_tipo_domanda, ordine++];
        let figlioId = Number(figlio.id);
        if (daEliminare.delete(figlioId)) {
          await conn.query(
            'UPDATE esercizi SET titolo = ?, testo = ?, tipo = ?, lang = ?, id_tipo_domanda = ?, ordine_nel_gruppo = ? WHERE id = ?',
            [...valori, figlioId]
          );
        } else {
          const [nuovo] = await conn.query(
            `INSERT INTO esercizi
               (titolo, testo, tipo, lang, id_tipo_domanda, ordine_nel_gruppo, id_materia, id_autore, evaluate_complexity, id_esercizio_padre)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`,
            [...valori, existing[0].id_materia, req.session.user.id, req.params.id]
          );
          figlioId = nuovo.insertId;
        }
        immaginiMancanti.push(...await immagini.sincronizzaImmaginiEsercizio(conn, figlioId, figlio.testo));
        await sincronizzaOpzioni(conn, figlioId, figlio.opzioni);
      }
      if (daEliminare.size) await conn.query('DELETE FROM esercizi WHERE id IN (?)', [[...daEliminare]]);
    } else {
      await conn.query('UPDATE esercizi SET modalita_punteggio = NULL WHERE id = ?', [req.params.id]);
    }

    await conn.commit();
    res.json({ success: true, immagini_mancanti: [...new Set(immaginiMancanti)] });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ error: 'Errore server.' });
  } finally {
    conn.release();
  }
});


// DELETE /api/manager/esercizi/:id
// Nota: opzioni_risposta non ha ON DELETE CASCADE → elimina manuale prima dell'esercizio.
//       Tutto il resto (test_case, esercizi_tag, risposte_utente, esercizi_esercitazioni)
//       ha CASCADE e viene rimosso automaticamente.
router.delete('/esercizi/:id', requireAuth(), async (req, res) => {
  try {
    const [rows] = await db.query('SELECT id_materia FROM esercizi WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Esercizio non trovato.' });

    const ok = await checkAccessByMateria(req.session.user.id, rows[0].id_materia, res);
    if (!ok) return;

    // immagini_esercizi non ha ON DELETE CASCADE: si rimuovono prima i collegamenti
    // dell'esercizio e delle sue sotto-domande (le immagini restano nella libreria del corso)
    await immagini.scollegaImmaginiEsercizio(db, req.params.id);

    const [figliRows] = await db.query('SELECT id FROM esercizi WHERE id_esercizio_padre = ?', [req.params.id]);
    for (const f of figliRows) {
      await db.query('DELETE FROM opzioni_risposta WHERE id_esercizio = ?', [f.id]);
    }
    await db.query('DELETE FROM esercizi WHERE id_esercizio_padre = ?', [req.params.id]);
    await db.query('DELETE FROM opzioni_risposta WHERE id_esercizio = ?', [req.params.id]);
    await db.query('DELETE FROM esercizi WHERE id = ?',                   [req.params.id]);

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server.' });
  }
});


// ─────────────────────────────────────────────────────────────────────────────
// 3. TAG
// ─────────────────────────────────────────────────────────────────────────────

// GET /api/manager/materia/:id/tag
// Ritorna i tag con il conteggio di utilizzo
router.get('/materia/:id/tag', requireAuth(), checkManagerAccess, async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT t.*,
        (SELECT COUNT(*) FROM esercizi_tag WHERE id_tag = t.id) AS uso
      FROM tag t
      WHERE t.id_materia = ?
      ORDER BY t.nome_tag
    `, [req.params.id]);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server.' });
  }
});


// POST /api/manager/materia/:id/tag
router.post('/materia/:id/tag', requireAuth(), checkManagerAccess, async (req, res) => {
  const { nome_tag, tipo = 'PUBBLICO' } = req.body;
  if (!nome_tag?.trim()) return res.status(400).json({ error: 'Nome tag obbligatorio.' });

  try {
    const [existing] = await db.query(
      'SELECT id FROM tag WHERE nome_tag = ? AND id_materia = ?',
      [nome_tag.trim(), req.params.id]
    );
    if (existing.length) return res.status(400).json({ error: 'Un tag con questo nome esiste già.' });

    const [result] = await db.query(
      'INSERT INTO tag (nome_tag, id_materia, tipo) VALUES (?, ?, ?)',
      [nome_tag.trim(), req.params.id, tipo]
    );
    res.json({
      id: result.insertId,
      nome_tag: nome_tag.trim(),
      id_materia: parseInt(req.params.id),
      tipo,
      uso: 0,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server.' });
  }
});


// PUT /api/manager/tag/:id
router.put('/tag/:id', requireAuth(), async (req, res) => {
  const { nome_tag, tipo = 'PUBBLICO' } = req.body;
  if (!nome_tag?.trim()) return res.status(400).json({ error: 'Nome tag obbligatorio.' });

  try {
    const [rows] = await db.query('SELECT id_materia FROM tag WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Tag non trovato.' });

    const ok = await checkAccessByMateria(req.session.user.id, rows[0].id_materia, res);
    if (!ok) return;

    await db.query(
      'UPDATE tag SET nome_tag = ?, tipo = ? WHERE id = ?',
      [nome_tag.trim(), tipo, req.params.id]
    );
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server.' });
  }
});


// DELETE /api/manager/tag/:id
// Il backend blocca l'eliminazione se il tag è in uso da almeno un esercizio
router.delete('/tag/:id', requireAuth(), async (req, res) => {
  try {
    const [rows] = await db.query('SELECT id_materia FROM tag WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Tag non trovato.' });

    const ok = await checkAccessByMateria(req.session.user.id, rows[0].id_materia, res);
    if (!ok) return;

    const [[{ uso }]] = await db.query(
      'SELECT COUNT(*) AS uso FROM esercizi_tag WHERE id_tag = ?', [req.params.id]
    );
    if (uso > 0) {
      return res.status(400).json({
        error: `Impossibile eliminare: il tag è usato da ${uso} esercizi. Rimuovilo prima dagli esercizi.`,
      });
    }

    await db.query('DELETE FROM tag WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server.' });
  }
});


// PUT /api/manager/materia/:id/limiti
// Aggiorna max_esercizi_esercitazione e max_esercizi_esame
router.put('/materia/:id/limiti', requireAuth(), checkManagerAccess, async (req, res) => {
  const { max_esercizi_esercitazione, max_esercizi_esame, minuti_per_es_simulazione } = req.body;

  if (
    !Number.isInteger(Number(max_esercizi_esercitazione)) || Number(max_esercizi_esercitazione) < 1 ||
    !Number.isInteger(Number(max_esercizi_esame))         || Number(max_esercizi_esame)         < 1 ||
    !Number.isInteger(Number(minuti_per_es_simulazione))  || Number(minuti_per_es_simulazione)  < 1
  ) {
    return res.status(400).json({ error: "I valori devono essere numeri interi positivi." });
  }

  try {
    await db.query(
      'UPDATE materie SET max_esercizi_esercitazione = ?, max_esercizi_esame = ?, minuti_per_es_simulazione = ? WHERE id = ?',
      [Number(max_esercizi_esercitazione), Number(max_esercizi_esame), Number(minuti_per_es_simulazione), req.params.id]
    );
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server.' });
  }
});













// ─────────────────────────────────────────────────────────────────────────────
// 4. RISORSE CORSO (risorse_corso)
// ─────────────────────────────────────────────────────────────────────────────

// GET /api/manager/materia/:id/risorse
router.get('/materia/:id/risorse', requireAuth(), checkManagerAccess, async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM risorse_corso WHERE id_materia = ? ORDER BY id DESC',
      [req.params.id]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server.' });
  }
});


// GET /api/manager/risorse/:id
// Dettaglio di una singola risorsa (usato per eventuali refresh puntuali)
router.get('/risorse/:id', requireAuth(), async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM risorse_corso WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Risorsa non trovata.' });

    const ok = await checkAccessByMateria(req.session.user.id, rows[0].id_materia, res);
    if (!ok) return;

    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server.' });
  }
});


// POST /api/manager/materia/:id/risorse
// Crea una nuova risorsa utile per la materia
router.post('/materia/:id/risorse', requireAuth(), checkManagerAccess, async (req, res) => {
  const { titolo, contenuto } = req.body;

  if (!titolo?.trim())    return res.status(400).json({ error: 'Il titolo è obbligatorio.' });
  if (!contenuto?.trim()) return res.status(400).json({ error: 'Il contenuto è obbligatorio.' });

  try {
    const [result] = await db.query(
      'INSERT INTO risorse_corso (titolo, contenuto, id_materia) VALUES (?, ?, ?)',
      [titolo.trim(), contenuto.trim(), req.params.id]
    );
    res.json({
      id: result.insertId,
      titolo: titolo.trim(),
      contenuto: contenuto.trim(),
      id_materia: parseInt(req.params.id),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server.' });
  }
});


// PUT /api/manager/risorse/:id
// Aggiorna una risorsa esistente
router.put('/risorse/:id', requireAuth(), async (req, res) => {
  const { titolo, contenuto } = req.body;

  if (!titolo?.trim())    return res.status(400).json({ error: 'Il titolo è obbligatorio.' });
  if (!contenuto?.trim()) return res.status(400).json({ error: 'Il contenuto è obbligatorio.' });

  try {
    const [rows] = await db.query('SELECT id_materia FROM risorse_corso WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Risorsa non trovata.' });

    const ok = await checkAccessByMateria(req.session.user.id, rows[0].id_materia, res);
    if (!ok) return;

    await db.query(
      'UPDATE risorse_corso SET titolo = ?, contenuto = ? WHERE id = ?',
      [titolo.trim(), contenuto.trim(), req.params.id]
    );
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server.' });
  }
});


// DELETE /api/manager/risorse/:id
router.delete('/risorse/:id', requireAuth(), async (req, res) => {
  try {
    const [rows] = await db.query('SELECT id_materia FROM risorse_corso WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Risorsa non trovata.' });

    const ok = await checkAccessByMateria(req.session.user.id, rows[0].id_materia, res);
    if (!ok) return;

    await db.query('DELETE FROM risorse_corso WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server.' });
  }
});


// ─────────────────────────────────────────────────────────────────────────────
// SESSIONI (esercitazioni + simulazioni) di un corso
// ─────────────────────────────────────────────────────────────────────────────

// GET /api/manager/materia/:id/sessioni
// Lista di tutte le sessioni (esercitazioni + esami) per questa materia
router.get('/materia/:id/sessioni', requireAuth(), checkManagerAccess, async (req, res) => {
  try {
    const [sessioni] = await db.query(`
      SELECT
        e.id, e.id_utente, e.tipo, e.consegnata,
        e.data_ora_inizio, e.data_ora_fine,
        e.data_ora_scadenza, e.data_ora_scadenza_revisione,
        u.nome, u.cognome, u.email,
        COUNT(DISTINCT ee.id_esercizio)  AS num_esercizi,
        COUNT(DISTINCT ru.id)            AS num_risposte,
        COALESCE(AVG(ru.punteggio), NULL) AS punteggio_medio
      FROM esercitazioni e
      JOIN utenti u ON u.id = e.id_utente
      LEFT JOIN esercizi_esercitazioni ee ON ee.id_esercitazione = e.id
      LEFT JOIN risposte_utente ru ON ru.id_esercitazione = e.id
      WHERE e.id_materia = ?
      GROUP BY e.id
      ORDER BY e.data_ora_inizio DESC
    `, [req.params.id]);

    res.json(sessioni);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server.' });
  }
});


// GET /api/manager/sessioni/:id
// Dettaglio completo di una sessione: esercizi ordinati + risposta utente + esito test
router.get('/sessioni/:id', requireAuth(), async (req, res) => {
  try {
    // Info sessione + utente
    const [sessRows] = await db.query(`
      SELECT e.*, u.nome, u.cognome, u.email
      FROM esercitazioni e
      JOIN utenti u ON u.id = e.id_utente
      WHERE e.id = ?
    `, [req.params.id]);
    if (!sessRows.length) return res.status(404).json({ error: 'Sessione non trovata.' });
    const sessione = sessRows[0];

    // Controllo accesso (usa id_materia diretto dalla sessione)
    const ok = await checkAccessByMateria(req.session.user.id, sessione.id_materia, res);
    if (!ok) return;

    // Esercizi con risposta utente, ordinati per ordine_esercizio
    const [esercizi] = await db.query(`
      SELECT
        ex.id, ex.titolo, ex.testo, ex.id_tipo_domanda, ex.lang,
        td.nome_tipo,
        ee.ordine_esercizio,
        ru.risposta, ru.punteggio,
        ru.test_case_passati, ru.test_case_totali,
        ru.esito_test_case, ru.data_ora AS data_risposta
      FROM esercizi_esercitazioni ee
      JOIN esercizi ex      ON ex.id  = ee.id_esercizio
      JOIN tipi_domanda td  ON td.id  = ex.id_tipo_domanda
      LEFT JOIN risposte_utente ru
        ON ru.id_esercizio    = ex.id
       AND ru.id_esercitazione = ee.id_esercitazione
      WHERE ee.id_esercitazione = ?
      ORDER BY ee.ordine_esercizio ASC
    `, [req.params.id]);

    // Opzioni risposta per gli esercizi di tipo choice/completamento/select
    const ids = esercizi.map(e => e.id);
    const opzioni = ids.length
      ? (await db.query(
          'SELECT id, id_esercizio, testo_opzione, corretta FROM opzioni_risposta WHERE id_esercizio IN (?)',
          [ids]
        ))[0]
      : [];

    // Sotto-domande (esercizi compositi), con la risposta/punteggio di ciascuna
    const figli = ids.length
      ? (await db.query(
          `SELECT ex.*, td.nome_tipo,
                  ru.risposta, ru.punteggio, ru.esito_test_case, ru.data_ora AS data_risposta
           FROM esercizi ex
           JOIN tipi_domanda td ON td.id = ex.id_tipo_domanda
           LEFT JOIN risposte_utente ru
             ON ru.id_esercizio = ex.id AND ru.id_esercitazione = ?
           WHERE ex.id_esercizio_padre IN (?)
           ORDER BY ex.ordine_nel_gruppo`,
          [req.params.id, ids]
        ))[0]
      : [];

    // image:ID → /uploads/images/<file> nei testi mostrati nella revisione della sessione
    await immagini.risolviImmaginiInRighe([...esercizi, ...figli]);

    const idsFigli = figli.map(f => f.id);
    const opzioniFigli = idsFigli.length
      ? (await db.query(
          'SELECT id, id_esercizio, testo_opzione, corretta FROM opzioni_risposta WHERE id_esercizio IN (?)',
          [idsFigli]
        ))[0]
      : [];

    res.json({
      ...sessione,
      esercizi: esercizi.map(e => ({
        ...e,
        esito_test_case: e.esito_test_case ? JSON.parse(e.esito_test_case) : [],
        opzioni: opzioni.filter(o => o.id_esercizio === e.id),
        figli: figli.filter(f => f.id_esercizio_padre === e.id).map(f => ({
          ...f,
          esito_test_case: f.esito_test_case ? JSON.parse(f.esito_test_case) : [],
          opzioni: opzioniFigli.filter(o => o.id_esercizio === f.id),
        })),
      })),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server.' });
  }
});


// DELETE /api/manager/sessioni/:id
// Elimina una sessione e tutte le risposte associate
router.delete('/sessioni/:id', requireAuth(), async (req, res) => {
  try {
    const [sessRows] = await db.query(
      'SELECT id_materia FROM esercitazioni WHERE id = ?', [req.params.id]
    );
    if (!sessRows.length) return res.status(404).json({ error: 'Sessione non trovata.' });

    const ok = await checkAccessByMateria(req.session.user.id, sessRows[0].id_materia, res);
    if (!ok) return;

    // Elimina risposte e sessione (esercizi_esercitazioni in CASCADE se configurato,
    // altrimenti viene gestito dalla delete sotto)
    await db.query('DELETE FROM risposte_utente       WHERE id_esercitazione = ?', [req.params.id]);
    await db.query('DELETE FROM esercizi_esercitazioni WHERE id_esercitazione = ?', [req.params.id]);
    await db.query('DELETE FROM esercitazioni          WHERE id = ?',               [req.params.id]);

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server.' });
  }
});


// ─────────────────────────────────────────────────────────────────────────────
// 5. IMMAGINI (immagini_uploads + immagini_esercizi)
//    I file stanno in backend/uploads/images; nei testi degli esercizi si usano
//    con <img src="image:ID">.
// ─────────────────────────────────────────────────────────────────────────────

// Righe "esercizio in cui compare l'immagine", raggruppate per immagine
async function eserciziPerImmagini(idImmagini) {
  if (!idImmagini.length) return new Map();
  const [rows] = await db.query(`
    SELECT ie.id_immagine, e.id, e.titolo, e.tipo, e.id_esercizio_padre, e.ordine_nel_gruppo,
           p.titolo AS titolo_padre
      FROM immagini_esercizi ie
      JOIN esercizi e      ON e.id = ie.id_esercizio
      LEFT JOIN esercizi p ON p.id = e.id_esercizio_padre
     WHERE ie.id_immagine IN (?)
     ORDER BY COALESCE(e.id_esercizio_padre, e.id), e.ordine_nel_gruppo
  `, [idImmagini]);
  const mappa = new Map();
  for (const r of rows) {
    const { id_immagine, ...es } = r;
    if (!mappa.has(id_immagine)) mappa.set(id_immagine, []);
    mappa.get(id_immagine).push(es);
  }
  return mappa;
}

// Arricchisce una riga di immagini_uploads con url, dimensione del file ed esercizi collegati
async function dettaglioImmagine(img, esercizi = []) {
  const dimensione = await immagini.dimensioneFile(img.nome_file);
  // "esercizi_principali": esercizi di primo livello coinvolti (una sotto-domanda conta come il suo padre)
  const principali = new Set(esercizi.map(e => e.id_esercizio_padre || e.id));
  return {
    ...img,
    url: immagini.urlImmagine(img.nome_file),
    dimensione,
    file_presente: dimensione !== null,
    esercizi,
    uso: principali.size,
  };
}


// GET /api/manager/materia/:id/immagini
// Libreria immagini del corso, con gli esercizi in cui ciascuna compare
router.get('/materia/:id/immagini', requireAuth(), checkManagerAccess, async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT iu.id, iu.nome_file, iu.id_utente, iu.id_materia, u.nome AS nome_utente, u.cognome AS cognome_utente
        FROM immagini_uploads iu
        LEFT JOIN utenti u ON u.id = iu.id_utente
       WHERE iu.id_materia = ?
       ORDER BY iu.id DESC
    `, [req.params.id]);

    const perImmagine = await eserciziPerImmagini(rows.map(r => r.id));
    const lista = await Promise.all(rows.map(r => dettaglioImmagine(r, perImmagine.get(r.id) || [])));
    res.json(lista);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server.' });
  }
});


// POST /api/manager/materia/:id/immagini
// Carica una o più immagini. Body JSON: { immagini: [{ nome, dati }] } dove "dati" è il
// contenuto del file come data URL (base64). Ogni immagine riceve un id univoco e viene
// salvata come <id>.<estensione> (es. 133.png) in uploads/images.
router.post('/materia/:id/immagini', requireAuth(), checkManagerAccess, async (req, res) => {
  const elenco = Array.isArray(req.body?.immagini) ? req.body.immagini : [];
  if (!elenco.length) return res.status(400).json({ error: 'Nessuna immagine ricevuta.' });
  if (elenco.length > 10) return res.status(400).json({ error: 'Puoi caricare al massimo 10 immagini per volta.' });

  const caricate = [];
  const errori = [];

  for (const item of elenco) {
    const nomeOriginale = String(item?.nome || 'immagine').slice(0, 200);

    let file;
    try {
      file = immagini.decodificaImmagine(item?.dati);
    } catch (e) {
      errori.push({ nome: nomeOriginale, error: e.message });
      continue;
    }

    // Riga e file vengono creati insieme: se la scrittura del file fallisce la riga
    // viene annullata (rollback), così non restano record senza file.
    const conn = await db.getConnection();
    let nomeFile = null;
    let fileScritto = false;
    try {
      await conn.beginTransaction();
      const [r] = await conn.query(
        'INSERT INTO immagini_uploads (id_utente, id_materia, nome_file) VALUES (?, ?, ?)',
        [req.session.user.id, req.params.id, '']
      );
      nomeFile = `${r.insertId}.${file.ext}`;
      await immagini.salvaFileImmagine(nomeFile, file.buffer);
      fileScritto = true;
      await conn.query('UPDATE immagini_uploads SET nome_file = ? WHERE id = ?', [nomeFile, r.insertId]);
      await conn.commit();

      caricate.push(await dettaglioImmagine({
        id: r.insertId, nome_file: nomeFile, id_utente: req.session.user.id, id_materia: Number(req.params.id),
      }));
    } catch (e) {
      await conn.rollback().catch(() => {});
      if (fileScritto) await immagini.eliminaFileImmagine(nomeFile).catch(() => {});
      console.error('Caricamento immagine:', e);
      errori.push({ nome: nomeOriginale, error: 'Errore durante il salvataggio del file.' });
    } finally {
      conn.release();
    }
  }

  const status = caricate.length ? 200 : 400;
  res.status(status).json({ caricate, errori, ...(caricate.length ? {} : { error: errori[0]?.error || 'Nessuna immagine caricata.' }) });
});


// GET /api/manager/immagini/:id
// Dettaglio di un'immagine con l'elenco degli esercizi in cui compare
router.get('/immagini/:id', requireAuth(), async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM immagini_uploads WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Immagine non trovata.' });

    const ok = await checkAccessByMateria(req.session.user.id, rows[0].id_materia, res);
    if (!ok) return;

    res.json(await dettaglioImmagine(rows[0], await immagini.eserciziConImmagine(rows[0].id)));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server.' });
  }
});


// DELETE /api/manager/immagini/:id[?forza=1]
// Elimina l'immagine: record in immagini_uploads, collegamenti in immagini_esercizi e file
// in uploads/images. Se l'immagine compare in qualche esercizio serve la conferma esplicita
// (forza=1), altrimenti risponde 409 con l'elenco degli esercizi coinvolti.
router.delete('/immagini/:id', requireAuth(), async (req, res) => {
  const forza = req.query.forza === '1' || req.query.forza === 'true';
  let conn;
  try {
    const [rows] = await db.query('SELECT * FROM immagini_uploads WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Immagine non trovata.' });
    const img = rows[0];

    const ok = await checkAccessByMateria(req.session.user.id, img.id_materia, res);
    if (!ok) return;

    const esercizi = await immagini.eserciziConImmagine(img.id);
    if (esercizi.length && !forza) {
      return res.status(409).json({
        error: `L'immagine compare in ${esercizi.length} esercizi: conferma l'eliminazione.`,
        esercizi,
      });
    }

    // 1) database (transazione): collegamenti + record
    conn = await db.getConnection();
    await conn.beginTransaction();
    await conn.query('DELETE FROM immagini_esercizi WHERE id_immagine = ?', [img.id]);
    await conn.query('DELETE FROM immagini_uploads WHERE id = ?', [img.id]);
    await conn.commit();

    // 2) file su disco: dopo il commit, così un errore del database non lascia
    //    un record che punta a un file già cancellato
    let avviso = null;
    try {
      await immagini.eliminaFileImmagine(img.nome_file);
    } catch (e) {
      console.error('Eliminazione file immagine:', e);
      avviso = `Record eliminato, ma il file "${img.nome_file}" non è stato rimosso dal server.`;
    }

    res.json({ success: true, esercizi_scollegati: esercizi.length, avviso });
  } catch (err) {
    if (conn) await conn.rollback().catch(() => {});
    console.error(err);
    res.status(500).json({ error: 'Errore server.' });
  } finally {
    if (conn) conn.release();
  }
});











module.exports = router;

/**
 * routes/immagini/immagini.js
 * Montare in server.js con:  app.use("/api/immagini", require("./routes/immagini/immagini"))
 *
 * Risoluzione dei riferimenti "image:ID" usati nei testi degli esercizi
 * (<img src="image:31">) nel percorso reale del file in /uploads/images.
 * Usata dallo script globale del frontend (window.Nexus.Images in /js/global.js).
 */

const express = require("express");
const router = express.Router();

const { requireAuth } = require("../middleware/authorization");
const { mappaImmagini, urlImmagine } = require("../../services/immagini");

const MAX_ID_PER_RICHIESTA = 200;


// GET /api/immagini/risolvi?ids=1,2,3
// → { immagini: [{ id, url }] } (gli id inesistenti non compaiono nella risposta)
router.get("/risolvi", requireAuth(), async (req, res) => {
  try {
    const ids = String(req.query.ids || "")
      .split(",")
      .map(s => Number(s.trim()))
      .filter(n => Number.isInteger(n) && n > 0)
      .slice(0, MAX_ID_PER_RICHIESTA);

    const mappa = await mappaImmagini(ids);
    res.json({
      immagini: [...mappa.entries()].map(([id, nome_file]) => ({ id, url: urlImmagine(nome_file) })),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Errore server." });
  }
});


module.exports = router;

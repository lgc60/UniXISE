/**
 * services/immagini.js
 * Funzioni globali per la gestione delle immagini degli esercizi.
 *
 * Nei testi degli esercizi le immagini sono salvate come riferimento all'id della
 * tabella immagini_uploads:   <img src="image:31" />
 * In fase di visualizzazione il riferimento va sostituito con il percorso reale
 * del file:                    <img src="/uploads/images/31.png" />
 */

const fs = require("fs/promises");
const path = require("path");
const db = require("../conn/db");

// Cartella fisica dei file e percorso pubblico (servito da express.static in server.js)
const UPLOAD_DIR = path.join(__dirname, "..", "uploads", "images");
const PUBLIC_PATH = "/uploads/images";

// Formati accettati: riconosciuti dai "magic bytes" del file, non dall'estensione
// dichiarata dal client. SVG escluso di proposito (può contenere script).
const FORMATI = [
  { ext: "png",  mime: "image/png",  test: b => b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  { ext: "jpg",  mime: "image/jpeg", test: b => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { ext: "gif",  mime: "image/gif",  test: b => b.length > 6 && b.slice(0, 6).toString("ascii").match(/^GIF8[79]a$/) },
  { ext: "webp", mime: "image/webp", test: b => b.length > 12 && b.slice(0, 4).toString("ascii") === "RIFF" && b.slice(8, 12).toString("ascii") === "WEBP" },
];
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB per immagine

// riconosce sia src="image:12" che src='image:12' (con eventuali spazi)
const IMG_REF_REGEX = /(<img\b[^>]*?\bsrc\s*=\s*)(["'])image:(\d+)\2/gi;


// ─────────────────────────────────────────────────────────────────────────────
// Percorsi
// ─────────────────────────────────────────────────────────────────────────────

/** URL pubblico di un file in uploads/images (il nome viene codificato per l'uso in un attributo src). */
function urlImmagine(nomeFile) {
  return `${PUBLIC_PATH}/${encodeURIComponent(nomeFile)}`;
}

/**
 * Percorso assoluto sicuro di un file in uploads/images.
 * Usa solo il nome base: impedisce di uscire dalla cartella (es. "../../server.js").
 */
function percorsoFile(nomeFile) {
  const base = path.basename(String(nomeFile || ""));
  if (!base || base === "." || base === "..") throw new Error("Nome file non valido.");
  const completo = path.join(UPLOAD_DIR, base);
  if (path.dirname(completo) !== UPLOAD_DIR) throw new Error("Percorso file non valido.");
  return completo;
}


// ─────────────────────────────────────────────────────────────────────────────
// Riferimenti image:ID nei testi
// ─────────────────────────────────────────────────────────────────────────────

/** Insieme degli id immagine referenziati in un testo HTML. */
function estraiIdImmagini(html) {
  const ids = new Set();
  if (!html) return ids;
  for (const m of String(html).matchAll(IMG_REF_REGEX)) ids.add(Number(m[3]));
  return ids;
}

/** Mappa id → nome_file per gli id richiesti. */
async function mappaImmagini(ids, conn = db) {
  const lista = [...new Set([...ids].map(Number).filter(n => Number.isInteger(n) && n > 0))];
  if (!lista.length) return new Map();
  const [rows] = await conn.query("SELECT id, nome_file FROM immagini_uploads WHERE id IN (?)", [lista]);
  return new Map(rows.map(r => [Number(r.id), r.nome_file]));
}

/**
 * Sostituisce in un testo HTML ogni src="image:ID" con il percorso reale del file.
 * Le immagini inesistenti restano "image:ID": il resolver globale del frontend
 * le mostra come "immagine non disponibile".
 * Aggiunge data-image-id per conservare il riferimento originale.
 */
function sostituisciImmagini(html, mappa) {
  if (!html || !mappa || !mappa.size) return html;
  return String(html).replace(IMG_REF_REGEX, (match, prima, apice, id) => {
    const nome = mappa.get(Number(id));
    if (!nome) return match;
    return `${prima}${apice}${urlImmagine(nome)}${apice} data-image-id=${apice}${id}${apice}`;
  });
}

/**
 * Risolve i riferimenti alle immagini in un insieme di righe (es. esercizi e figli),
 * con una sola query. Modifica le righe sul posto e le restituisce.
 */
async function risolviImmaginiInRighe(righe, campi = ["testo"]) {
  const elenco = (Array.isArray(righe) ? righe : [righe]).filter(Boolean);
  const ids = new Set();
  for (const r of elenco) for (const c of campi) for (const id of estraiIdImmagini(r[c])) ids.add(id);
  if (!ids.size) return righe;
  const mappa = await mappaImmagini(ids);
  for (const r of elenco) for (const c of campi) if (typeof r[c] === "string") r[c] = sostituisciImmagini(r[c], mappa);
  return righe;
}


// ─────────────────────────────────────────────────────────────────────────────
// Collegamenti immagini_esercizi
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Allinea la tabella immagini_esercizi al testo di un esercizio: rimuove i
 * collegamenti dell'esercizio e inserisce quelli delle immagini presenti nel testo.
 * Da chiamare dentro la transazione di creazione/modifica dell'esercizio.
 * Restituisce gli id referenziati nel testo che non esistono in immagini_uploads.
 */
async function sincronizzaImmaginiEsercizio(conn, idEsercizio, html) {
  await conn.query("DELETE FROM immagini_esercizi WHERE id_esercizio = ?", [idEsercizio]);
  const ids = estraiIdImmagini(html);
  if (!ids.size) return [];
  const esistenti = await mappaImmagini(ids, conn);
  const validi = [...ids].filter(id => esistenti.has(id));
  if (validi.length) {
    await conn.query(
      "INSERT INTO immagini_esercizi (id_immagine, id_esercizio) VALUES ?",
      [validi.map(id => [id, idEsercizio])]
    );
  }
  return [...ids].filter(id => !esistenti.has(id));
}

/**
 * Rimuove i collegamenti alle immagini di un esercizio e delle sue sotto-domande.
 * Necessario prima di eliminare gli esercizi: immagini_esercizi non ha ON DELETE CASCADE.
 */
async function scollegaImmaginiEsercizio(conn, idEsercizio, soloFigli = false) {
  if (!soloFigli) await conn.query("DELETE FROM immagini_esercizi WHERE id_esercizio = ?", [idEsercizio]);
  await conn.query(
    `DELETE ie FROM immagini_esercizi ie
       JOIN esercizi e ON e.id = ie.id_esercizio
      WHERE e.id_esercizio_padre = ?`,
    [idEsercizio]
  );
}

/** Esercizi (con eventuale esercizio padre) in cui compare un'immagine. */
async function eserciziConImmagine(idImmagine, conn = db) {
  const [rows] = await conn.query(
    `SELECT e.id, e.titolo, e.tipo, e.id_esercizio_padre, e.ordine_nel_gruppo,
            p.titolo AS titolo_padre
       FROM immagini_esercizi ie
       JOIN esercizi e      ON e.id = ie.id_esercizio
       LEFT JOIN esercizi p ON p.id = e.id_esercizio_padre
      WHERE ie.id_immagine = ?
      ORDER BY COALESCE(e.id_esercizio_padre, e.id), e.ordine_nel_gruppo`,
    [idImmagine]
  );
  return rows;
}


// ─────────────────────────────────────────────────────────────────────────────
// File su disco
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Decodifica un'immagine inviata come data URL / base64 e ne verifica formato e dimensione.
 * Restituisce { buffer, ext, mime } oppure lancia un errore con messaggio per l'utente.
 */
function decodificaImmagine(dati) {
  if (typeof dati !== "string" || !dati.length) throw new Error("File mancante.");
  const base64 = dati.includes(",") ? dati.slice(dati.indexOf(",") + 1) : dati;
  if (!/^[A-Za-z0-9+/=\s]+$/.test(base64)) throw new Error("Contenuto del file non valido.");
  const buffer = Buffer.from(base64, "base64");
  if (!buffer.length) throw new Error("Il file è vuoto.");
  if (buffer.length > MAX_BYTES) throw new Error(`Il file supera la dimensione massima di ${MAX_BYTES / 1024 / 1024} MB.`);
  const formato = FORMATI.find(f => f.test(buffer));
  if (!formato) throw new Error("Formato non supportato: sono ammesse immagini PNG, JPG, GIF o WEBP.");
  return { buffer, ext: formato.ext, mime: formato.mime };
}

/** Scrive un nuovo file in uploads/images senza mai sovrascriverne uno esistente. */
async function salvaFileImmagine(nomeFile, buffer) {
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(percorsoFile(nomeFile), buffer, { flag: "wx" });
}

/**
 * Elimina un file da uploads/images.
 * - accetta solo nomi di file interni alla cartella (nessun path traversal);
 * - se il file non esiste già, non è un errore (operazione idempotente);
 * - restituisce true se il file è stato rimosso, false se non c'era.
 */
async function eliminaFileImmagine(nomeFile) {
  const percorso = percorsoFile(nomeFile);
  try {
    await fs.unlink(percorso);
    return true;
  } catch (errore) {
    if (errore.code === "ENOENT") return false;
    throw errore;
  }
}

/** Dimensione in byte di un file in uploads/images (null se assente). */
async function dimensioneFile(nomeFile) {
  try {
    const st = await fs.stat(percorsoFile(nomeFile));
    return st.size;
  } catch {
    return null;
  }
}


module.exports = {
  UPLOAD_DIR,
  PUBLIC_PATH,
  MAX_BYTES,
  urlImmagine,
  estraiIdImmagini,
  mappaImmagini,
  sostituisciImmagini,
  risolviImmaginiInRighe,
  sincronizzaImmaginiEsercizio,
  scollegaImmaginiEsercizio,
  eserciziConImmagine,
  decodificaImmagine,
  salvaFileImmagine,
  eliminaFileImmagine,
  dimensioneFile,
};

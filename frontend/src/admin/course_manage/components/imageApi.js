// ─────────────────────────────────────────────────────────────────────────────
// Funzioni condivise per la libreria immagini del corso
// (sezione "Immagini" della gestione corso e selettore immagini dell'editor)
// ─────────────────────────────────────────────────────────────────────────────

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // deve combaciare con il limite del backend
export const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/gif", "image/webp"];

// Riferimento da inserire nel testo di un esercizio
export const imageRef = (id) => `<img src="image:${id}" />`;

export function formatBytes(bytes) {
  if (bytes == null) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Impossibile leggere il file."));
    reader.readAsDataURL(file);
  });
}

export async function fetchImmagini(materiaId) {
  const r = await fetch(`/api/manager/materia/${materiaId}/immagini`);
  const data = await r.json();
  if (!r.ok) throw new Error(data.error || "Errore nel caricamento delle immagini.");
  return data;
}

/**
 * Carica i file uno alla volta (una richiesta per file, per restare sotto il limite
 * di dimensione delle richieste JSON). Restituisce { caricate, errori }.
 */
export async function uploadImmagini(materiaId, files, onProgress) {
  const caricate = [];
  const errori = [];
  const lista = Array.from(files || []);

  for (let i = 0; i < lista.length; i++) {
    const file = lista[i];
    onProgress?.(i, lista.length, file.name);

    if (!ACCEPTED_TYPES.includes(file.type)) {
      errori.push({ nome: file.name, error: "Formato non supportato (PNG, JPG, GIF o WEBP)." });
      continue;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      errori.push({ nome: file.name, error: `Supera ${formatBytes(MAX_IMAGE_BYTES)}.` });
      continue;
    }

    try {
      const dati = await readAsDataUrl(file);
      const r = await fetch(`/api/manager/materia/${materiaId}/immagini`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ immagini: [{ nome: file.name, dati }] }),
      });
      const data = await r.json().catch(() => ({}));
      if (data.caricate?.length) caricate.push(...data.caricate.map(img => ({ ...img, nome_originale: file.name })));
      if (data.errori?.length) errori.push(...data.errori);
      else if (!r.ok) errori.push({ nome: file.name, error: data.error || "Errore durante il caricamento." });
    } catch {
      errori.push({ nome: file.name, error: "Errore di rete." });
    }
  }
  onProgress?.(lista.length, lista.length, null);
  return { caricate, errori };
}

export async function deleteImmagine(id, forza = false) {
  const r = await fetch(`/api/manager/immagini/${id}${forza ? "?forza=1" : ""}`, { method: "DELETE" });
  const data = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, data };
}

// Descrizione leggibile dell'esercizio in cui compare un'immagine
export function descriviEsercizio(e) {
  if (e.id_esercizio_padre) {
    return `${e.titolo_padre || "Esercizio #" + e.id_esercizio_padre} — sotto-domanda ${e.ordine_nel_gruppo ?? ""}`.trim();
  }
  return e.titolo || `Esercizio #${e.id}`;
}

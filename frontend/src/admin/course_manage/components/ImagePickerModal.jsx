import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import ImageUploadZone from "./ImageUploadZone";
import { fetchImmagini, formatBytes, imageRef } from "./imageApi";

// ─────────────────────────────────────────────────────────────────────────────
// Selettore immagini per il testo di un esercizio.
// Mostra la libreria del corso, permette di caricare nuove immagini al volo e
// restituisce l'immagine scelta: il chiamante inserisce <img src="image:ID">.
// Props:
//   materiaId – id del corso
//   onSelect(img) – immagine scelta ({ id, nome_file, url, ... })
//   onClose – chiusura senza scelta
// ─────────────────────────────────────────────────────────────────────────────
export default function ImagePickerModal({ materiaId, onSelect, onClose }) {
  const [immagini, setImmagini] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    let active = true;
    fetchImmagini(materiaId)
      .then(data => { if (active) setImmagini(data); })
      .catch(e => { if (active) setError(e.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [materiaId]);

  // Esc chiude il selettore
  useEffect(() => {
    const onKey = e => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);

  function handleUploaded({ caricate, errori }) {
    if (caricate.length) {
      setImmagini(prev => [...caricate, ...prev]);
      setSelectedId(caricate[0].id);
      setSearch("");
    }
    setError(errori.length ? errori.map(e => `${e.nome}: ${e.error}`).join(" — ") : "");
  }

  const q = search.trim().toLowerCase().replace(/^#/, "");
  const filtrate = immagini.filter(img =>
    !q || String(img.id) === q || (img.nome_file || "").toLowerCase().includes(q)
  );
  const selected = immagini.find(img => img.id === selectedId) || null;

  // portal su document.body: il selettore si apre sopra il modale dell'esercizio
  return createPortal(
    <div className="image-picker-overlay" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="image-picker-card" role="dialog" aria-modal="true" aria-label="Inserisci immagine">

        <div className="image-picker-header">
          <h2 style={{ fontWeight: 800, fontSize: "1.1rem", display: "flex", alignItems: "center", gap: 8 }}>
            <span className="material-symbols-outlined" style={{ color: "var(--primary)" }}>add_photo_alternate</span>
            Inserisci immagine
          </h2>
          <button type="button" className="btn btn-ghost" onClick={onClose} style={{ padding: "6px" }} title="Chiudi">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="image-picker-body">
          <ImageUploadZone materiaId={materiaId} onUploaded={handleUploaded} compact />

          <input
            className="form-input"
            placeholder="Cerca per ID o nome file..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />

          {error && (
            <div style={{ color: "var(--accent-danger)", fontSize: ".85rem", display: "flex", gap: 6, alignItems: "center" }}>
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>error</span>{error}
            </div>
          )}

          {loading ? (
            <div style={{ textAlign: "center", padding: "2rem", color: "var(--text-muted)" }}>Caricamento immagini...</div>
          ) : filtrate.length === 0 ? (
            <div style={{ textAlign: "center", padding: "2rem", color: "var(--text-muted)" }}>
              <span className="material-symbols-outlined" style={{ fontSize: 40, display: "block", marginBottom: 6 }}>image_search</span>
              {immagini.length ? "Nessuna immagine trovata." : "La libreria del corso è vuota: carica un'immagine qui sopra."}
            </div>
          ) : (
            <div className="image-grid">
              {filtrate.map(img => (
                <div
                  key={img.id}
                  className={`image-card selectable ${selectedId === img.id ? "selected" : ""}`}
                  onClick={() => setSelectedId(img.id)}
                  onDoubleClick={() => onSelect(img)}
                  title="Doppio clic per inserire"
                >
                  <div className="image-thumb">
                    {img.file_presente === false
                      ? <span className="material-symbols-outlined">broken_image</span>
                      : <img src={img.url} alt={img.nome_file} loading="lazy" />}
                  </div>
                  <div className="image-card-body">
                    <div className="image-card-name" title={img.nome_file}>#{img.id} · {img.nome_file}</div>
                    <div className="image-card-meta">
                      <span>{formatBytes(img.dimensione)}</span>
                      <span className={`image-usage-badge ${img.uso ? "" : "unused"}`}>
                        {img.uso ? `${img.uso} es.` : "nuova"}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="image-picker-footer">
          <div style={{ fontSize: ".82rem", color: "var(--text-muted)", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {selected
              ? <>Verrà inserito <code className="image-code" style={{ padding: "2px 6px" }}>{imageRef(selected.id)}</code></>
              : "Seleziona un'immagine (doppio clic per inserirla subito)."}
          </div>
          <div style={{ display: "flex", gap: 10, flexShrink: 0 }}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>Annulla</button>
            <button type="button" className="btn btn-primary" disabled={!selected} onClick={() => selected && onSelect(selected)}>
              Inserisci immagine
            </button>
          </div>
        </div>

      </div>
    </div>,
    document.body
  );
}

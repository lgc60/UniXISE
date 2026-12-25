import React, { useState } from "react";
import ImageUploadZone from "./ImageUploadZone";
import { formatBytes, imageRef, deleteImmagine, descriviEsercizio } from "./imageApi";

// ─────────────────────────────────────────────────────────────────────────────
// Libreria immagini del corso (sezione "Immagini" della gestione corso)
// Props:
//   materiaId           – id del corso
//   immagini, setImmagini – stato della lista (gestito da CourseManage)
//   openModal, closeModal, triggerNotification – servizi globali (ModalContext / TriggerNotification)
//   onOpenEsercizio(id) – apre il modale di modifica dell'esercizio indicato
// ─────────────────────────────────────────────────────────────────────────────

const FILTRI = [
  { id: "tutte",        label: "Tutte",          test: () => true },
  { id: "usate",        label: "Usate",          test: img => img.uso > 0 },
  { id: "inutilizzate", label: "Inutilizzate",   test: img => img.uso === 0 },
  { id: "mancanti",     label: "File mancante",  test: img => !img.file_presente },
];

function VisibilitaMini({ tipo }) {
  const esame = tipo === "ESAME";
  return (
    <span style={{
      color: esame ? "var(--accent-warning)" : "var(--accent-success)",
      border: `1px solid ${esame ? "color-mix(in srgb, var(--accent-warning) 27%, transparent)" : "color-mix(in srgb, var(--accent-success) 27%, transparent)"}`,
      padding: "2px 8px", borderRadius: 999, fontSize: ".7rem", fontWeight: 700, whiteSpace: "nowrap",
    }}>
      {esame ? "Esame" : "Pubblico"}
    </span>
  );
}

// Tabella degli esercizi in cui compare un'immagine (usata nei modali)
function TabellaEsercizi({ esercizi, onOpen }) {
  if (!esercizi?.length) {
    return <div style={{ color: "var(--text-muted)", fontSize: ".9rem" }}>Non è usata in nessun esercizio.</div>;
  }
  return (
    <div style={{ maxHeight: 260, overflowY: "auto", border: "1px solid var(--border-color)", borderRadius: "var(--radius-sm)" }}>
      <table className="admin-table" style={{ margin: 0 }}>
        <thead>
          <tr>
            <th>ID</th>
            <th>Esercizio</th>
            <th>Visibilità</th>
            {onOpen && <th style={{ textAlign: "right" }}>Azioni</th>}
          </tr>
        </thead>
        <tbody>
          {esercizi.map(e => (
            <tr key={e.id}>
              <td style={{ padding: "8px 10px", color: "var(--text-muted)", fontSize: ".8rem" }}>#{e.id_esercizio_padre || e.id}</td>
              <td style={{ padding: "8px 10px", fontSize: ".85rem" }}>{descriviEsercizio(e)}</td>
              <td style={{ padding: "8px 10px" }}><VisibilitaMini tipo={e.tipo} /></td>
              {onOpen && (
                <td style={{ padding: "8px 10px", textAlign: "right" }}>
                  <button
                    className="btn btn-ghost"
                    style={{ padding: "4px 8px" }}
                    title="Apri l'esercizio"
                    onClick={() => onOpen(e.id_esercizio_padre || e.id)}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: 16 }}>open_in_new</span>
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function ImageLibrary({ materiaId, immagini, setImmagini, openModal, closeModal, triggerNotification, onOpenEsercizio }) {
  const [search, setSearch] = useState("");
  const [filtro, setFiltro] = useState("tutte");

  // ── Caricamento ───────────────────────────────────────────────────────────
  function handleUploaded({ caricate, errori }) {
    if (caricate.length) {
      setImmagini(prev => [...caricate, ...prev]);
      triggerNotification(
        caricate.length === 1 ? "Immagine caricata" : "Immagini caricate",
        caricate.length === 1
          ? `Salvata come ${caricate[0].nome_file} (ID ${caricate[0].id}).`
          : `${caricate.length} immagini aggiunte alla libreria.`,
        "success"
      );
    }
    if (errori.length) {
      triggerNotification(
        "Alcuni file non sono stati caricati",
        errori.map(e => `${e.nome}: ${e.error}`).join(" — "),
        "error"
      );
    }
  }

  // ── Copia del riferimento da incollare in un testo ────────────────────────
  async function copiaRiferimento(img) {
    try {
      await navigator.clipboard.writeText(imageRef(img.id));
      triggerNotification("Riferimento copiato", `${imageRef(img.id)} copiato negli appunti.`, "success");
    } catch {
      triggerNotification("Copia non riuscita", `Copia manualmente: ${imageRef(img.id)}`, "error");
    }
  }

  // ── Dettaglio ─────────────────────────────────────────────────────────────
  function apriDettaglio(img) {
    openModal({
      title: `Immagine #${img.id}`,
      max_width: "46rem",
      content: (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div className="image-preview-large">
            {img.file_presente
              ? <img src={img.url} alt={img.nome_file} />
              : <div style={{ color: "var(--accent-danger)", padding: 20 }}>File non trovato sul server ({img.nome_file}).</div>}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: "10px 20px" }}>
            {[
              { label: "ID", value: img.id },
              { label: "File", value: img.nome_file },
              { label: "Dimensione", value: formatBytes(img.dimensione) },
              { label: "Caricata da", value: img.nome_utente ? `${img.nome_utente} ${img.cognome_utente || ""}` : "—" },
            ].map(({ label, value }) => (
              <div key={label} style={{ minWidth: 0 }}>
                <div style={{ fontSize: ".72rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".5px", color: "var(--text-muted)", marginBottom: 4 }}>{label}</div>
                <div style={{ fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis" }}>{value}</div>
              </div>
            ))}
          </div>
          <div>
            <div style={{ fontSize: ".72rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".5px", color: "var(--text-muted)", marginBottom: 6 }}>
              Riferimento da usare nel testo
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <code className="image-code">{imageRef(img.id)}</code>
              <button className="btn btn-secondary" style={{ padding: "5px 10px" }} onClick={() => copiaRiferimento(img)}>
                <span className="material-symbols-outlined" style={{ fontSize: 16, verticalAlign: "middle" }}>content_copy</span>
              </button>
            </div>
          </div>
          <div>
            <div style={{ fontSize: ".72rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".5px", color: "var(--text-muted)", marginBottom: 6 }}>
              Esercizi in cui compare ({img.uso})
            </div>
            <TabellaEsercizi esercizi={img.esercizi} onOpen={id => { closeModal?.(); onOpenEsercizio?.(id); }} />
          </div>
        </div>
      ),
      cancelText: "Chiudi",
      confirmText: "Elimina",
      style: "normal",
      onConfirm: () => { confermaEliminazione(img); return "preventClose"; },
    });
  }

  // ── Eliminazione (con elenco degli esercizi coinvolti) ────────────────────
  async function confermaEliminazione(img) {
    // dati aggiornati sull'utilizzo prima di chiedere conferma
    let dettaglio = img;
    try {
      const r = await fetch(`/api/manager/immagini/${img.id}`);
      if (r.ok) dettaglio = await r.json();
    } catch { /* si usa il dato già in lista */ }

    const usata = dettaglio.esercizi?.length > 0;
    openModal({
      title: "Elimina immagine",
      max_width: "44rem",
      style: "warning",
      content: (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
            <div className="image-thumb" style={{ width: 120, height: 80, borderRadius: "var(--radius-sm)", border: "1px solid var(--border-color)", flexShrink: 0 }}>
              {dettaglio.file_presente
                ? <img src={dettaglio.url} alt={dettaglio.nome_file} />
                : <span className="material-symbols-outlined">broken_image</span>}
            </div>
            <div>
              Sei sicuro di voler eliminare l'immagine <strong>#{dettaglio.id}</strong> ({dettaglio.nome_file})?
              <br />
              <span style={{ color: "var(--accent-danger)", fontSize: ".9rem" }}>
                Il file verrà rimosso dal server: l'operazione è irreversibile.
              </span>
            </div>
          </div>
          {usata ? (
            <>
              <div style={{
                background: "color-mix(in srgb, var(--accent-warning) 9%, transparent)", border: "1px solid color-mix(in srgb, var(--accent-warning) 27%, transparent)",
                borderLeft: "4px solid var(--accent-warning)", borderRadius: "var(--radius-sm)",
                padding: "10px 14px", fontSize: ".9rem",
              }}>
                L'immagine compare in <strong>{dettaglio.esercizi.length}</strong>{" "}
                {dettaglio.esercizi.length === 1 ? "esercizio" : "esercizi"}: dopo l'eliminazione, in quei testi verrà
                mostrato il segnaposto "Immagine non disponibile" finché non li aggiornerai.
              </div>
              <TabellaEsercizi esercizi={dettaglio.esercizi} />
            </>
          ) : (
            <div style={{ color: "var(--text-muted)", fontSize: ".9rem" }}>L'immagine non è usata in nessun esercizio.</div>
          )}
        </div>
      ),
      confirmText: "Elimina",
      cancelText: "Annulla",
      onConfirm: async () => {
        const { ok, data } = await deleteImmagine(dettaglio.id, true);
        if (!ok) { triggerNotification("Errore", data.error || "Eliminazione non riuscita.", "error"); return; }
        setImmagini(prev => prev.filter(x => x.id !== dettaglio.id));
        triggerNotification(
          "Immagine eliminata",
          data.avviso || `Immagine #${dettaglio.id} rimossa${data.esercizi_scollegati ? ` (scollegata da ${data.esercizi_scollegati} esercizi)` : ""}.`,
          data.avviso ? "error" : "success"
        );
      },
    });
  }

  // ── Filtri ────────────────────────────────────────────────────────────────
  const testoRicerca = search.trim().toLowerCase();
  const filtrate = immagini.filter(img => {
    if (!FILTRI.find(f => f.id === filtro).test(img)) return false;
    if (!testoRicerca) return true;
    const id = testoRicerca.replace(/^#/, "");
    return String(img.id) === id
      || (img.nome_file || "").toLowerCase().includes(testoRicerca)
      || (img.esercizi || []).some(e => descriviEsercizio(e).toLowerCase().includes(testoRicerca));
  });
  const conteggi = Object.fromEntries(FILTRI.map(f => [f.id, immagini.filter(f.test).length]));

  return (
    <div className="admin-table-card">

      <div style={{ marginBottom: 20 }}>
        <ImageUploadZone materiaId={materiaId} onUploaded={handleUploaded} />
      </div>

      {immagini.length > 0 && (
        <>
          <div className="admin-toolbar" style={{ flexWrap: "wrap", gap: 12 }}>
            <div className="admin-search">
              <input
                className="form-input"
                placeholder="Cerca per ID, nome file o esercizio..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            <div style={{ fontSize: ".85rem", color: "var(--text-muted)", whiteSpace: "nowrap", marginLeft: "auto" }}>
              {filtrate.length} / {immagini.length} immagini
            </div>
          </div>

          <div className="tags-container" style={{ marginBottom: 20 }}>
            {FILTRI.map(f => (f.id === "mancanti" && !conteggi.mancanti) ? null : (
              <span
                key={f.id}
                className={`tag-pill ${filtro === f.id ? "selected" : ""}`}
                onClick={() => setFiltro(f.id)}
              >
                {f.label} ({conteggi[f.id]})
              </span>
            ))}
          </div>
        </>
      )}

      {filtrate.length === 0 ? (
        <div style={{ textAlign: "center", padding: "2.5rem 1rem", color: "var(--text-muted)" }}>
          <span className="material-symbols-outlined" style={{ fontSize: 44, display: "block", marginBottom: 10 }}>image</span>
          {immagini.length === 0
            ? <>Nessuna immagine ancora.<br />Caricane una con l'area qui sopra.</>
            : "Nessuna immagine corrisponde ai filtri."}
        </div>
      ) : (
        <div className="image-grid">
          {filtrate.map(img => (
            <div className="image-card" key={img.id}>
              <div className="image-thumb" style={{ cursor: "pointer" }} onClick={() => apriDettaglio(img)} title="Dettaglio">
                {img.file_presente
                  ? <img src={img.url} alt={img.nome_file} loading="lazy" />
                  : <span className="material-symbols-outlined">broken_image</span>}
              </div>
              <div className="image-card-body">
                <div className="image-card-name" title={img.nome_file}>#{img.id} · {img.nome_file}</div>
                <div className="image-card-meta">
                  <span>{formatBytes(img.dimensione)}</span>
                  {!img.file_presente
                    ? <span className="image-usage-badge missing">file mancante</span>
                    : <span className={`image-usage-badge ${img.uso ? "" : "unused"}`}>
                        {img.uso ? `${img.uso} ${img.uso === 1 ? "esercizio" : "esercizi"}` : "inutilizzata"}
                      </span>}
                </div>
              </div>
              <div className="image-card-actions">
                <button className="btn btn-ghost" style={{ padding: "5px" }} title="Dettaglio ed esercizi" onClick={() => apriDettaglio(img)}>
                  <span className="material-symbols-outlined" style={{ fontSize: 17 }}>visibility</span>
                </button>
                <button className="btn btn-ghost" style={{ padding: "5px" }} title={`Copia ${imageRef(img.id)}`} onClick={() => copiaRiferimento(img)}>
                  <span className="material-symbols-outlined" style={{ fontSize: 17 }}>content_copy</span>
                </button>
                <button className="btn btn-ghost" style={{ padding: "5px", color: "var(--accent-danger)" }} title="Elimina" onClick={() => confermaEliminazione(img)}>
                  <span className="material-symbols-outlined" style={{ fontSize: 17 }}>delete</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

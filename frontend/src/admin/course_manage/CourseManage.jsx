import React, { useState, useEffect, useContext } from "react";
import ModalContext from "../../global_components/modal/ModalContext";
import TriggerNotificationContext from "../../global_components/triggerNotification/TriggerNotificationContext";
import UserProfile, { getUserInfo } from "../../global_components/userProfile/UserProfile";
import Loader from "../../global_components/loader/Loader";
import ExerciseModal from "./components/ExerciseModal";
import ImageLibrary from "./components/ImageLibrary";
import MathText from './components/MathText.jsx';

import { Helmet } from 'react-helmet-async'

// ─────────────────────────────────────────────────────────────────────────────
// Override fetch: reindirizza al login su 401
// ─────────────────────────────────────────────────────────────────────────────
const originalFetch = window.fetch;
window.fetch = async (...args) => {
  const response = await originalFetch(...args);
  if (response.status === 401) window.location.href = "/login_page/";
  return response;
};

// ─────────────────────────────────────────────────────────────────────────────
// Costanti UI
// ─────────────────────────────────────────────────────────────────────────────
const TIPO_META = {
  1: { label: "Codice",          icon: "code",                   },
  2: { label: "Scelta singola",  icon: "radio_button_checked",   },
  3: { label: "Scelta multipla", icon: "check_box",              },
  4: { label: "Risposta aperta", icon: "edit_note",              },
  5: { label: "Completamento",   icon: "text_fields",            },
  7: { label: "Scelta select",   icon: "arrow_drop_down_circle", },
};

// ID materia dalla query-string
const materiaId = new URLSearchParams(window.location.search).get("id");

// ─────────────────────────────────────────────────────────────────────────────
// Badge Tipo esercizio
// ─────────────────────────────────────────────────────────────────────────────
function TypeBadge({ tipo }) {
  const meta = TIPO_META[tipo] || { label: tipo, icon: "quiz" };
  return (
    <span style={{
      background: "var(--primary-light)", color: "var(--primary)",
      padding: "3px 10px", borderRadius: "999px",
      fontSize: ".73rem", fontWeight: 700,
      display: "inline-flex", alignItems: "center", gap: 4, whiteSpace: "nowrap",
    }}>
      <span className="material-symbols-outlined" style={{ fontSize: 13 }}>{meta.icon}</span>
      {meta.label}
    </span>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Badge Visibilità (PUBBLICO / ESAME)
// ─────────────────────────────────────────────────────────────────────────────
function VisibilitaBadge({ tipo }) {
  const isEsame = tipo === "ESAME";
  return (
    <span style={{
      background: isEsame ? "color-mix(in srgb, var(--accent-warning) 13%, transparent)" : "color-mix(in srgb, var(--accent-success) 13%, transparent)",
      color:      isEsame ? "var(--accent-warning)"   : "var(--accent-success)",
      border:     `1px solid ${isEsame ? "color-mix(in srgb, var(--accent-warning) 27%, transparent)" : "color-mix(in srgb, var(--accent-success) 27%, transparent)"}`,
      padding: "3px 10px", borderRadius: "999px",
      fontSize: ".73rem", fontWeight: 700, whiteSpace: "nowrap",
    }}>
      {isEsame ? "Esame" : "Pubblico"}
    </span>
  );
}


// ─────────────────────────────────────────────────────────────────────────────
// Sezione espandibile/comprimibile (usata per Tag ed Esercizi)
// ─────────────────────────────────────────────────────────────────────────────
function CollapsibleSection({ title, badge, open, onToggle, headerExtra, children }) {
  return (
    <div>
      <div
        className="section-header collapsible-section-header"
        onClick={onToggle}
        role="button"
        tabIndex={0}
        aria-expanded={open}
        onKeyDown={e => (e.key === "Enter" || e.key === " ") && onToggle()}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
          <span
            className="material-symbols-outlined collapsible-chevron"
            style={{
              fontSize: 22,
              transform: open ? "rotate(90deg)" : "rotate(0deg)",
              transition: "transform .18s ease",
              flexShrink: 0,
            }}
          >
            chevron_right
          </span>
          <h2 className="section-title" style={{ margin: 0 }}>{title}</h2>
          {badge != null && (
            <span style={{ fontSize: ".85rem", color: "var(--text-muted)", whiteSpace: "nowrap" }}>
              {badge}
            </span>
          )}
        </div>
        {headerExtra && (
          <div onClick={e => e.stopPropagation()}>
            {headerExtra}
          </div>
        )}
      </div>
      {open && <div className="collapsible-section-body">{children}</div>}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// COMPONENTE PRINCIPALE
// ─────────────────────────────────────────────────────────────────────────────
export default function App() {

  const { openModal, closeModal } = useContext(ModalContext);
  const { triggerNotification } = useContext(TriggerNotificationContext);

  // ── Tema ──────────────────────────────────────────────────────────────────
  const [theme, setTheme] = useState(() => localStorage.getItem("theme") || "dark");
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  // ── Utente ────────────────────────────────────────────────────────────────
  const [user, setUser] = useState(null);
  useEffect(() => { getUserInfo().then(u => setUser(u)); }, []);

  // ── Dati pagina ───────────────────────────────────────────────────────────
  const [materia,  setMateria]  = useState(null);
  const [esercizi, setEsercizi] = useState([]);
  const [tags,     setTags]     = useState([]);
  const [risorse,  setRisorse]  = useState([]);
  const [immagini, setImmagini] = useState([]);
  const [loading,  setLoading]  = useState(true);

  // ── Sezioni espandibili/comprimibili (chiuse di default) ────────────────────
  const [tagsSectionOpen,     setTagsSectionOpen]     = useState(false);
  const [eserciziSectionOpen, setEserciziSectionOpen] = useState(false);
  const [risorseSectionOpen,  setRisorseSectionOpen]  = useState(false);
  const [immaginiSectionOpen, setImmaginiSectionOpen] = useState(false);

  useEffect(() => {
    if (!materiaId) { setLoading(false); return; }
    Promise.all([
      fetch(`/api/manager/materia/${materiaId}`).then(r => r.json()),
      fetch(`/api/manager/materia/${materiaId}/esercizi`).then(r => r.json()),
      fetch(`/api/manager/materia/${materiaId}/tag`).then(r => r.json()),
      fetch(`/api/manager/materia/${materiaId}/risorse`).then(r => r.json()),
      fetch(`/api/manager/materia/${materiaId}/immagini`).then(r => r.json()),
    ])
      .then(([mat, eser, tg, ris, img]) => {
        setMateria(mat); setEsercizi(eser); setTags(tg); setRisorse(ris);
        setImmagini(Array.isArray(img) ? img : []);
      })
      .catch(err => console.error("Errore caricamento dati:", err))
      .finally(() => setLoading(false));
  }, []);

  // Ricarica la libreria immagini (i conteggi d'uso cambiano quando si salvano/eliminano esercizi)
  function reloadImmagini() {
    fetch(`/api/manager/materia/${materiaId}/immagini`)
      .then(r => r.json()).then(img => { if (Array.isArray(img)) setImmagini(img); });
  }

  // Ricarica solo esercizi (dopo create/update/delete)
  function reloadEsercizi() {
    fetch(`/api/manager/materia/${materiaId}/esercizi`)
      .then(r => r.json()).then(setEsercizi);
  }

  // Ricarica solo tag (dopo create/update/delete o quando un esercizio
  // crea un nuovo tag inline)
  function reloadTags() {
    fetch(`/api/manager/materia/${materiaId}/tag`)
      .then(r => r.json()).then(setTags);
  }

  // Ricarica solo risorse utili (dopo create/update/delete)
  function reloadRisorse() {
    fetch(`/api/manager/materia/${materiaId}/risorse`)
      .then(r => r.json()).then(setRisorse);
  }

  // ══════════════════════════════════════════════════════════════════════════
  // GESTIONE TAG
  // ══════════════════════════════════════════════════════════════════════════
  const [newTagNome,     setNewTagNome]     = useState("");
  const [newTagTipo,     setNewTagTipo]     = useState("PUBBLICO");
  const [addingTag,      setAddingTag]      = useState(false);
  const [tagSearch,      setTagSearch]      = useState("");
  const [editingTagId,   setEditingTagId]   = useState(null);
  const [editingTagNome, setEditingTagNome] = useState("");
  const [editingTagTipo, setEditingTagTipo] = useState("PUBBLICO");

  async function handleAddTag() {
    if (!newTagNome.trim()) return;
    setAddingTag(true);
    try {
      const r    = await fetch(`/api/manager/materia/${materiaId}/tag`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome_tag: newTagNome.trim(), tipo: newTagTipo }),
      });
      const data = await r.json();
      if (!r.ok) { triggerNotification("Errore", data.error, "error"); return; }
      setTags(prev => [...prev, data]);
      setNewTagNome("");
      triggerNotification("Tag creato", `"${data.nome_tag}" aggiunto.`, "success");
    } catch {
      triggerNotification("Errore", "Errore di rete.", "error");
    } finally {
      setAddingTag(false);
    }
  }

  async function handleSaveTag(id) {
    if (!editingTagNome.trim()) return;
    try {
      const r = await fetch(`/api/manager/tag/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome_tag: editingTagNome.trim(), tipo: editingTagTipo }),
      });
      const data = await r.json();
      if (!r.ok) { triggerNotification("Errore", data.error, "error"); return; }
      setTags(prev => prev.map(t =>
        t.id === id ? { ...t, nome_tag: editingTagNome.trim(), tipo: editingTagTipo } : t
      ));
      setEditingTagId(null);
      triggerNotification("Tag aggiornato", "Modifiche salvate.", "success");
    } catch {
      triggerNotification("Errore", "Errore di rete.", "error");
    }
  }

  function confirmDeleteTag(tag) {
    openModal({
      title: "Elimina tag",
      content: (
        <>
          Sei sicuro di voler eliminare il tag <strong>"{tag.nome_tag}"</strong>?
          {tag.uso > 0 && (
            <> È attualmente associato a <strong>{tag.uso} esercizi</strong> e non potrà essere eliminato.</>
          )}
        </>
      ),
      confirmText: "Elimina",
      cancelText: "Annulla",
      style: "warning",
      onConfirm: async () => {
        try {
          const r    = await fetch(`/api/manager/tag/${tag.id}`, { method: "DELETE" });
          const data = await r.json();
          if (!r.ok) { triggerNotification("Impossibile eliminare", data.error, "error"); return; }
          setTags(prev => prev.filter(t => t.id !== tag.id));
          triggerNotification("Tag eliminato", `"${tag.nome_tag}" rimosso.`, "success");
        } catch {
          triggerNotification("Errore", "Errore di rete.", "error");
        }
      },
    });
  }

  const filteredTagList = tags.filter(t =>
    !tagSearch || t.nome_tag.toLowerCase().includes(tagSearch.toLowerCase())
  );


  // ══════════════════════════════════════════════════════════════════════════
  // GESTIONE ESERCIZI
  // ══════════════════════════════════════════════════════════════════════════
  const [showExerciseModal,  setShowExerciseModal]  = useState(false);
  const [editingEsercizioId, setEditingEsercizioId] = useState(null);
  const [exerciseSearch,     setExerciseSearch]     = useState("");
  const [typeFilter,         setTypeFilter]         = useState(null); // null = tutti

  // Filtro data
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo,   setDateTo]   = useState("");

  // Edit limiti
  const [editingLimiti, setEditingLimiti] = useState(false);
  const [limitiForm,    setLimitiForm]    = useState({ esercitazione: "", esame: "", minutiSimulazione: "" });
  const [savingLimiti,  setSavingLimiti]  = useState(false);

  useEffect(() => {
    if (materia) setLimitiForm({
      esercitazione:     materia.max_esercizi_esercitazione ?? "",
      esame:             materia.max_esercizi_esame ?? "",
      minutiSimulazione: materia.minuti_per_es_simulazione ?? "",
    });
  }, [materia]);

  function openCreateModal() {
    setEditingEsercizioId(null);
    setShowExerciseModal(true);
  }

  function openEditModal(id) {
    setEditingEsercizioId(id);
    setShowExerciseModal(true);
  }

  function closeExerciseModal() {
    setShowExerciseModal(false);
    setEditingEsercizioId(null);
  }

  function handleExerciseSaved(data) {
    closeExerciseModal();
    reloadEsercizi();
    reloadTags(); // un nuovo tag potrebbe essere stato creato inline
    reloadImmagini(); // aggiornati i collegamenti immagini ↔ esercizi
    const mancanti = data?.immagini_mancanti || [];
    triggerNotification(
      editingEsercizioId ? "Esercizio aggiornato" : "Esercizio creato",
      mancanti.length
        ? `Salvato, ma il testo fa riferimento a immagini inesistenti: ${mancanti.map(id => "image:" + id).join(", ")}.`
        : "Operazione completata con successo.",
      mancanti.length ? "error" : "success"
    );
  }

  function confirmDeleteEsercizio(e) {
    openModal({
      title: "Elimina esercizio",
      content: (
        <>
          Sei sicuro di voler eliminare <strong>"{e.titolo || "questo esercizio"}"</strong>?
          <br />
          <span style={{ color: "var(--accent-danger)", fontSize: ".9rem" }}>
            L'operazione è irreversibile.
          </span>
        </>
      ),
      confirmText: "Elimina",
      cancelText: "Annulla",
      style: "warning",
      onConfirm: async () => {
        try {
          const r    = await fetch(`/api/manager/esercizi/${e.id}`, { method: "DELETE" });
          const data = await r.json();
          if (!r.ok) { triggerNotification("Errore", data.error, "error"); return; }
          setEsercizi(prev => prev.filter(ex => ex.id !== e.id));
          reloadImmagini(); // le immagini dell'esercizio restano in libreria, ma senza quel collegamento
          triggerNotification("Esercizio eliminato", "Eliminato con successo.", "success");
        } catch {
          triggerNotification("Errore", "Errore di rete.", "error");
        }
      },
    });
  }

  async function handleSaveLimiti() {
    setSavingLimiti(true);
    try {
      const r = await fetch(`/api/manager/materia/${materiaId}/limiti`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          max_esercizi_esercitazione: Number(limitiForm.esercitazione),
          max_esercizi_esame:         Number(limitiForm.esame),
          minuti_per_es_simulazione:  Number(limitiForm.minutiSimulazione),
        }),
      });
      const data = await r.json();
      if (!r.ok) { triggerNotification("Errore", data.error, "error"); return; }
      setMateria(prev => ({
        ...prev,
        max_esercizi_esercitazione: Number(limitiForm.esercitazione),
        max_esercizi_esame:         Number(limitiForm.esame),
        minuti_per_es_simulazione:  Number(limitiForm.minutiSimulazione),
      }));
      setEditingLimiti(false);
      triggerNotification("Limiti aggiornati", "Modifiche salvate.", "success");
    } catch {
      triggerNotification("Errore", "Errore di rete.", "error");
    } finally {
      setSavingLimiti(false);
    }
  }

  function openEsercizioDetail(e) {
    openModal({
      title: e.titolo || "Esercizio senza titolo",
      max_width: "52rem",
      content: (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Testo HTML */}
          <div>
            <div style={{ fontSize: ".75rem", fontWeight: 700, textTransform: "uppercase",
              letterSpacing: ".5px", color: "var(--text-muted)", marginBottom: 8 }}>Testo</div>
            <div style={{
              background: "var(--bg-primary)",
              border: "1px solid var(--border-color)",
              borderRadius: "var(--radius-sm)",
              padding: "14px 16px", lineHeight: 1.7, fontSize: ".95rem",
            }}>
              <MathText html={e.testo || "<em>Nessun testo.</em>"} />
            </div>
          </div>
          {/* Metadata */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: "12px 24px" }}>
            {[
              { label: "Tipo",        value: <TypeBadge tipo={e.id_tipo_domanda} /> },
              { label: "Visibilità",  value: <VisibilitaBadge tipo={e.tipo} /> },
              { label: "Aggiunto il", value: e.data_creazione
                  ? new Date(e.data_creazione).toLocaleDateString("it-IT", { day: "2-digit", month: "long", year: "numeric" })
                  : "—" },
              ...(e.lang ? [{ label: "Linguaggio", value: e.lang }] : []),
            ].map(({ label, value }) => (
              <div key={label}>
                <div style={{ fontSize: ".72rem", fontWeight: 700, textTransform: "uppercase",
                  letterSpacing: ".5px", color: "var(--text-muted)", marginBottom: 4 }}>{label}</div>
                <div style={{ fontWeight: 600 }}>{value}</div>
              </div>
            ))}
          </div>
          {/* Tag */}
          {(e.tag_nomi || []).length > 0 && (
            <div>
              <div style={{ fontSize: ".72rem", fontWeight: 700, textTransform: "uppercase",
                letterSpacing: ".5px", color: "var(--text-muted)", marginBottom: 8 }}>Tag</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {e.tag_nomi.map((t, i) => (
                  <span key={i} style={{
                    background: "var(--bg-primary)", border: "1px solid var(--border-color)",
                    borderRadius: "999px", padding: "3px 10px", fontSize: ".78rem", fontWeight: 600,
                  }}>{t}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      ),
      confirmText: "Modifica",
      cancelText:  "Chiudi",
      style: "normal",
      onConfirm: () => openEditModal(e.id),
    });
  }

  // Lista filtrata
  const filteredEsercizi = esercizi.filter(e => {
    const matchSearch = !exerciseSearch ||
      (e.titolo || "").toLowerCase().includes(exerciseSearch.toLowerCase());
    const matchType = typeFilter === null || e.id_tipo_domanda === typeFilter;
    const matchDate = (() => {
      if (!dateFrom && !dateTo) return true;
      const d = new Date(e.data_creazione);
      if (dateFrom && d < new Date(dateFrom)) return false;
      if (dateTo   && d > new Date(dateTo + "T23:59:59")) return false;
      return true;
    })();
    return matchSearch && matchType && matchDate;
  });

  // Conteggi per tipo (per le pill filtro)
  const typeCounts = esercizi.reduce((acc, e) => {
    acc[e.id_tipo_domanda] = (acc[e.id_tipo_domanda] || 0) + 1;
    return acc;
  }, {});


  // ══════════════════════════════════════════════════════════════════════════
  // GESTIONE RISORSE UTILI
  // ══════════════════════════════════════════════════════════════════════════
  const [risorsaSearch,          setRisorsaSearch]          = useState("");
  const [showAddRisorsa,         setShowAddRisorsa]         = useState(false);
  const [newRisorsaTitolo,       setNewRisorsaTitolo]       = useState("");
  const [newRisorsaContenuto,    setNewRisorsaContenuto]    = useState("");
  const [savingRisorsa,          setSavingRisorsa]          = useState(false);
  const [editingRisorsaId,       setEditingRisorsaId]       = useState(null);
  const [editingRisorsaTitolo,   setEditingRisorsaTitolo]   = useState("");
  const [editingRisorsaContenuto, setEditingRisorsaContenuto] = useState("");

  function stripHtml(html) {
    return (html || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  }

  async function handleAddRisorsa() {
    if (!newRisorsaTitolo.trim() || !newRisorsaContenuto.trim()) return;
    setSavingRisorsa(true);
    try {
      const r    = await fetch(`/api/manager/materia/${materiaId}/risorse`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ titolo: newRisorsaTitolo.trim(), contenuto: newRisorsaContenuto.trim() }),
      });
      const data = await r.json();
      if (!r.ok) { triggerNotification("Errore", data.error, "error"); return; }
      setRisorse(prev => [data, ...prev]);
      setNewRisorsaTitolo("");
      setNewRisorsaContenuto("");
      setShowAddRisorsa(false);
      triggerNotification("Risorsa creata", `"${data.titolo}" aggiunta.`, "success");
    } catch {
      triggerNotification("Errore", "Errore di rete.", "error");
    } finally {
      setSavingRisorsa(false);
    }
  }

  function startEditRisorsa(ris) {
    setRisorseSectionOpen(true);
    setEditingRisorsaId(ris.id);
    setEditingRisorsaTitolo(ris.titolo || "");
    setEditingRisorsaContenuto(ris.contenuto || "");
  }

  async function handleSaveRisorsa(id) {
    if (!editingRisorsaTitolo.trim() || !editingRisorsaContenuto.trim()) return;
    try {
      const r = await fetch(`/api/manager/risorse/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ titolo: editingRisorsaTitolo.trim(), contenuto: editingRisorsaContenuto.trim() }),
      });
      const data = await r.json();
      if (!r.ok) { triggerNotification("Errore", data.error, "error"); return; }
      setRisorse(prev => prev.map(x =>
        x.id === id ? { ...x, titolo: editingRisorsaTitolo.trim(), contenuto: editingRisorsaContenuto.trim() } : x
      ));
      setEditingRisorsaId(null);
      triggerNotification("Risorsa aggiornata", "Modifiche salvate.", "success");
    } catch {
      triggerNotification("Errore", "Errore di rete.", "error");
    }
  }

  function confirmDeleteRisorsa(ris) {
    openModal({
      title: "Elimina risorsa",
      content: (
        <>
          Sei sicuro di voler eliminare <strong>"{ris.titolo || "questa risorsa"}"</strong>?
          <br />
          <span style={{ color: "var(--accent-danger)", fontSize: ".9rem" }}>
            L'operazione è irreversibile.
          </span>
        </>
      ),
      confirmText: "Elimina",
      cancelText: "Annulla",
      style: "warning",
      onConfirm: async () => {
        try {
          const r    = await fetch(`/api/manager/risorse/${ris.id}`, { method: "DELETE" });
          const data = await r.json();
          if (!r.ok) { triggerNotification("Errore", data.error, "error"); return; }
          setRisorse(prev => prev.filter(x => x.id !== ris.id));
          triggerNotification("Risorsa eliminata", `"${ris.titolo}" rimossa.`, "success");
        } catch {
          triggerNotification("Errore", "Errore di rete.", "error");
        }
      },
    });
  }

  function openRisorsaDetail(ris) {
    openModal({
      title: ris.titolo || "Risorsa senza titolo",
      max_width: "52rem",
      content: (
        <div style={{
          background: "var(--bg-primary)",
          border: "1px solid var(--border-color)",
          borderRadius: "var(--radius-sm)",
          padding: "14px 16px", lineHeight: 1.7, fontSize: ".95rem",
        }}>
          <MathText html={ris.contenuto || "<em>Nessun contenuto.</em>"} />
        </div>
      ),
      confirmText: "Modifica",
      cancelText: "Chiudi",
      style: "normal",
      onConfirm: () => startEditRisorsa(ris),
    });
  }

  // Lista filtrata risorse
  const filteredRisorse = risorse.filter(r =>
    !risorsaSearch ||
    (r.titolo || "").toLowerCase().includes(risorsaSearch.toLowerCase()) ||
    stripHtml(r.contenuto).toLowerCase().includes(risorsaSearch.toLowerCase())
  );


  // ════════════════════════════════════════════════════════════════════════════
  // LOADER
  // ════════════════════════════════════════════════════════════════════════════
  if (loading) return <Loader />;

  if (!materiaId) {
    return (
      <div style={{ padding: "4rem", textAlign: "center", color: "var(--text-muted)" }}>
        <span className="material-symbols-outlined" style={{ fontSize: 48, display: "block", marginBottom: 12 }}>error</span>
        Nessun corso selezionato. Torna alla <a href="../home/">dashboard</a>.
      </div>
    );
  }


  // ════════════════════════════════════════════════════════════════════════════
  // RENDER
  // ════════════════════════════════════════════════════════════════════════════
  return (
    <>
    <Helmet>
        <title>{materia?.nome_materia ? `Gestione corso — ${materia.nome_materia}` : "Gestione corso"}</title>
      </Helmet>
      {/* ── SIDEBAR ── */}
      <aside className="sidebar">
        <img className="sidebar-brand" />
        <ul className="sidebar-menu">
          <li className="menu-item">
            <a href="../../home/">
              <span className="material-symbols-outlined">home</span>
              <span>Corsi</span>
            </a>
          </li>
          {user?.ruolo === "SUPERUSER" && (
            <li className="menu-item">
              <a href="/admin/">
                <span className="material-symbols-outlined">admin_panel_settings</span>
                <span>Amministrazione</span>
              </a>
            </li>
          )}
        </ul>
      </aside>

      {/* ── MAIN ── */}
      <main className="main-content">

        {/* Navbar */}
        <header className="navbar">
          <div className="nav-left">
            <a
              href="../../home/"
              style={{ color: "var(--text-muted)", display: "flex", alignItems: "center", gap: 4, textDecoration: "none" }}
              title="Torna alla dashboard"
            >
              <span className="material-symbols-outlined" style={{ fontSize: 20 }}>arrow_back</span>
            </a>
            <span style={{ fontWeight: 700, fontSize: "1.05rem", color: "var(--text-secondary)" }}>
              Gestione corso
            </span>
          </div>
          <div className="nav-right">
            <button
              className="theme-toggle-btn"
              onClick={() => setTheme(t => t === "dark" ? "light" : "dark")}
              title="Cambia tema"
            >
              <span className="material-symbols-outlined">
                {theme === "dark" ? "light_mode" : "dark_mode"}
              </span>
            </button>
            <UserProfile />
          </div>
        </header>

        <div className="dashboard-body">

          {/* ══ 1. BANNER MATERIA ════════════════════════════════════════════ */}
          <div style={{
            background: "linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%)",
            borderRadius: "var(--radius-lg)",
            padding: "clamp(1.5rem, 4vw, 2rem)",
            color: "#fff",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "1.5rem",
            flexWrap: "wrap",
            boxShadow: "var(--shadow-lg)",
          }}>
            <div style={{ minWidth: 0 }}>
              <h1 style={{ fontSize: "clamp(1.3rem, 3vw, 1.7rem)", fontWeight: 800, letterSpacing: "-.5px", marginBottom: 6 }}>
                {materia?.nome_materia}
              </h1>
              <p style={{ opacity: .85, fontSize: ".92rem", maxWidth: 520 }}>
                <MathText html={materia?.descrizione || "Nessuna descrizione."} />
              </p>
            </div>

            <div style={{ display: "flex", gap: 14, flexWrap: "wrap", alignItems: "flex-start" }}>
              {[
                { label: "Esercizi", value: esercizi.length },
                { label: "Tag",      value: tags.length },
                { label: "Risorse",  value: risorse.length },
                { label: "Immagini", value: immagini.length },
              ].map(({ label, value }) => (
                <div key={label} style={{
                  background: "rgba(255,255,255,.12)", backdropFilter: "blur(8px)",
                  border: "1px solid rgba(255,255,255,.15)",
                  borderRadius: "var(--radius-md)",
                  padding: "clamp(10px, 2vw, 14px) clamp(14px, 3vw, 22px)",
                  textAlign: "center", flexShrink: 0,
                }}>
                  <span style={{ fontSize: "clamp(1.2rem, 3vw, 1.6rem)", fontWeight: 800, display: "block" }}>
                    {value ?? "—"}
                  </span>
                  <span style={{ fontSize: ".68rem", textTransform: "uppercase", letterSpacing: ".5px", opacity: .8 }}>
                    {label}
                  </span>
                </div>
              ))}

              {/* Limiti editabili */}
              {editingLimiti ? (
                <div style={{
                  background: "rgba(255,255,255,.12)", backdropFilter: "blur(8px)",
                  border: "1px solid rgba(255,255,255,.25)", borderRadius: "var(--radius-md)",
                  padding: "12px 16px", display: "flex", flexDirection: "column", gap: 10,
                }}>
                  {[
                    { label: "Max esercit.", key: "esercitazione" },
                    { label: "Max esame",   key: "esame" },
                    { label: "Min/es. sim.", key: "minutiSimulazione" },
                  ].map(({ label, key }) => (
                    <div key={key} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ fontSize: ".72rem", textTransform: "uppercase", letterSpacing: ".5px", opacity: .8, minWidth: 80, color: "#fff" }}>
                        {label}
                      </span>
                      <input
                        type="number" min={1}
                        value={limitiForm[key]}
                        onChange={ev => setLimitiForm(p => ({ ...p, [key]: ev.target.value }))}
                        style={{
                          width: 64, padding: "4px 8px", borderRadius: 6,
                          border: "1px solid rgba(255,255,255,.4)",
                          background: "rgba(255,255,255,.15)", color: "#fff",
                          fontWeight: 700, fontSize: ".95rem", textAlign: "center",
                        }}
                      />
                    </div>
                  ))}
                  <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
                    <button onClick={handleSaveLimiti} disabled={savingLimiti} style={{
                      flex: 1, padding: "5px 0", borderRadius: 6, border: "none",
                      background: "rgba(255,255,255,.9)", color: "var(--primary)",
                      fontWeight: 700, fontSize: ".8rem", cursor: "pointer",
                    }}>
                      {savingLimiti ? "..." : "Salva"}
                    </button>
                    <button onClick={() => {
                      setEditingLimiti(false);
                      setLimitiForm({
                        esercitazione:     materia?.max_esercizi_esercitazione ?? "",
                        esame:             materia?.max_esercizi_esame ?? "",
                        minutiSimulazione: materia?.minuti_per_es_simulazione ?? "",
                      });
                    }} style={{
                      flex: 1, padding: "5px 0", borderRadius: 6,
                      border: "1px solid rgba(255,255,255,.4)", background: "transparent", color: "#fff",
                      fontWeight: 700, fontSize: ".8rem", cursor: "pointer",
                    }}>
                      Annulla
                    </button>
                  </div>
                </div>
              ) : (
                <div style={{
                  background: "rgba(255,255,255,.12)", backdropFilter: "blur(8px)",
                  border: "1px solid rgba(255,255,255,.15)", borderRadius: "var(--radius-md)",
                  padding: "clamp(10px, 2vw, 14px) clamp(14px, 3vw, 22px)",
                  flexShrink: 0, position: "relative",
                }}>
                  <button onClick={() => setEditingLimiti(true)} title="Modifica limiti" style={{
                    position: "absolute", top: 6, right: 6,
                    background: "rgba(255,255,255,.15)", border: "none",
                    borderRadius: 4, padding: "2px 4px", cursor: "pointer",
                    color: "#fff", lineHeight: 1, display: "flex",
                  }}>
                    <span className="material-symbols-outlined" style={{ fontSize: 14 }}>edit</span>
                  </button>
                  <div style={{ display: "flex", gap: 20 }}>
                    {[
                      { label: "Max esercit.", value: materia?.max_esercizi_esercitazione },
                      { label: "Max esame",   value: materia?.max_esercizi_esame },
                      { label: "Min/es. sim.", value: materia?.minuti_per_es_simulazione },
                    ].map(({ label, value }) => (
                      <div key={label} style={{ textAlign: "center" }}>
                        <span style={{ fontSize: "clamp(1.2rem, 3vw, 1.6rem)", fontWeight: 800, display: "block" }}>
                          {value ?? "—"}
                        </span>
                        <span style={{ fontSize: ".68rem", textTransform: "uppercase", letterSpacing: ".5px", opacity: .8 }}>
                          {label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>




          {/* ══ BOTTONE PER ANDARE ALLA PAGINA DELLE SESSIONI UTENTI ══════════════════════════════════════════════ */}
<div>
  <div className="section-header">
    <h2 className="section-title">Gestione sessioni</h2>
    <span style={{ fontSize: ".85rem", color: "var(--text-muted)" }}>
      Esercitazioni ed esami degli utenti
    </span>
  </div>

  <div className="practice-creator-box">
    <div style={{ marginBottom: 24 }}>
      <p className="practice-subtitle" style={{ marginBottom: 14 }}>
        Vai alle sessioni di pratica degli utenti.
      </p>
      <a
        className="btn btn-primary"
        href={"course_sessioni/?id=" + materiaId}
      >
        Sessioni utenti
      </a>
    </div>
  </div>
</div>







          {/* ══ 2. GESTIONE TAG ══════════════════════════════════════════════ */}
          <CollapsibleSection
            title="Gestione tag"
            badge={`${tags.length} ${tags.length === 1 ? "tag" : "tag"} disponibili`}
            open={tagsSectionOpen}
            onToggle={() => setTagsSectionOpen(o => !o)}
          >
            <div className="practice-creator-box">

              {/* Form aggiunta nuovo tag */}
              <div style={{ marginBottom: 24 }}>
                <p className="practice-subtitle" style={{ marginBottom: 14 }}>
                  Aggiungi un nuovo tag per categorizzare gli esercizi di questo corso.
                </p>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <input
                    className="form-input"
                    style={{ flex: 2, minWidth: 160 }}
                    placeholder="Nome nuovo tag..."
                    value={newTagNome}
                    onChange={e => setNewTagNome(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && handleAddTag()}
                  />
                  <select
                    className="form-input"
                    style={{ flex: 1, minWidth: 130 }}
                    value={newTagTipo}
                    onChange={e => setNewTagTipo(e.target.value)}
                  >
                    <option value="PUBBLICO">Pubblico</option>
                    <option value="ESAME">Esame</option>
                  </select>
                  <button
                    className="btn btn-primary"
                    onClick={handleAddTag}
                    disabled={!newTagNome.trim() || addingTag}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: 18, verticalAlign: "middle", marginRight: 4 }}>add</span>
                    {addingTag ? "Aggiunta..." : "Aggiungi tag"}
                  </button>
                </div>
              </div>

              {/* Lista tag esistenti */}
              {tags.length === 0 ? (
                <div style={{ textAlign: "center", padding: "1.5rem", color: "var(--text-muted)" }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 36, display: "block", marginBottom: 6 }}>label_off</span>
                  Nessun tag ancora. Creane uno sopra.
                </div>
              ) : (
                <>
                  {tags.length > 5 && (
                    <input
                      className="form-input"
                      style={{ marginBottom: 14 }}
                      placeholder="Cerca tra i tag..."
                      value={tagSearch}
                      onChange={e => setTagSearch(e.target.value)}
                    />
                  )}
                <br></br>
                  <div className="admin-recent-list" style={{ gap: 12 }}>
                    {filteredTagList.map(tag => (
                      
                      <div className="admin-recent-item" key={tag.id}>

                        {editingTagId === tag.id ? (
                          /* Modalità modifica inline */
                          <div style={{ display: "flex", gap: 8, flex: 1, flexWrap: "wrap", alignItems: "center" }}>
                            <input
                              className="form-input"
                              style={{ flex: 2, minWidth: 140 }}
                              value={editingTagNome}
                              onChange={e => setEditingTagNome(e.target.value)}
                              onKeyDown={e => {
                                if (e.key === "Enter")  handleSaveTag(tag.id);
                                if (e.key === "Escape") setEditingTagId(null);
                              }}
                              autoFocus
                            />
                            <select
                              className="form-input"
                              style={{ flex: 1, minWidth: 110 }}
                              value={editingTagTipo}
                              onChange={e => setEditingTagTipo(e.target.value)}
                            >
                              <option value="PUBBLICO">Pubblico</option>
                              <option value="ESAME">Esame</option>
                            </select>
                            <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                              <button
                                className="btn btn-primary"
                                onClick={() => handleSaveTag(tag.id)}
                                style={{ padding: "7px 12px" }}
                                title="Salva"
                              >
                                <span className="material-symbols-outlined" style={{ fontSize: 16 }}>check</span>
                              </button>
                              <button
                                className="btn btn-ghost"
                                onClick={() => setEditingTagId(null)}
                                style={{ padding: "7px 12px" }}
                                title="Annulla"
                              >
                                <span className="material-symbols-outlined" style={{ fontSize: 16 }}>close</span>
                              </button>
                            </div>
                          </div>
                        ) : (
                          /* Modalità visualizzazione */
                          <>
                            <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0, overflow: "hidden" }}>
                              <span className="material-symbols-outlined" style={{ fontSize: 18, color: "var(--primary)", flexShrink: 0 }}>
                                label
                              </span>
                              <div style={{ fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                {tag.nome_tag}
                              </div>
                              <VisibilitaBadge tipo={tag.tipo} />
                            </div>

                            <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
                              <span className="admin-badge">{tag.uso} esercizi</span>
                              <button
                                className="btn btn-ghost"
                                style={{ padding: "6px" }}
                                title="Modifica"
                                onClick={() => {
                                  setEditingTagId(tag.id);
                                  setEditingTagNome(tag.nome_tag);
                                  setEditingTagTipo(tag.tipo);
                                }}
                              >
                                <span className="material-symbols-outlined" style={{ fontSize: 18 }}>edit</span>
                              </button>
                              <button
                                className="btn btn-ghost"
                                style={{ padding: "6px", color: "var(--accent-danger)" }}
                                title="Elimina"
                                onClick={() => confirmDeleteTag(tag)}
                              >
                                <span className="material-symbols-outlined" style={{ fontSize: 18 }}>delete</span>
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                      
                    ))}
                    {filteredTagList.length === 0 && tagSearch && (
                      <div style={{ textAlign: "center", padding: "1rem", color: "var(--text-muted)", fontSize: ".9rem" }}>
                        Nessun tag trovato per "{tagSearch}".
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </CollapsibleSection>


          {/* ══ 3. GESTIONE ESERCIZI ═════════════════════════════════════════ */}
          <CollapsibleSection
            title="Esercizi"
            badge={`${esercizi.length} ${esercizi.length === 1 ? "esercizio" : "esercizi"}`}
            open={eserciziSectionOpen}
            onToggle={() => setEserciziSectionOpen(o => !o)}
            headerExtra={
              <button className="btn btn-primary" onClick={openCreateModal}>
                <span className="material-symbols-outlined" style={{ fontSize: 18, verticalAlign: "middle", marginRight: 4 }}>add</span>
                Nuovo esercizio
              </button>
            }
          >
            <div className="admin-table-card">

              {/* Toolbar ricerca + filtro data */}
              <div className="admin-toolbar" style={{ flexWrap: "wrap", gap: 12 }}>
                <div className="admin-search">
                  <input
                    className="form-input"
                    placeholder="Cerca per titolo..."
                    value={exerciseSearch}
                    onChange={e => setExerciseSearch(e.target.value)}
                  />
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <span style={{ fontSize: ".82rem", color: "var(--text-muted)", whiteSpace: "nowrap" }}>Dal</span>
                  <input
                    type="date" className="form-input" style={{ width: 148 }}
                    value={dateFrom} onChange={e => setDateFrom(e.target.value)}
                  />
                  <span style={{ fontSize: ".82rem", color: "var(--text-muted)", whiteSpace: "nowrap" }}>Al</span>
                  <input
                    type="date" className="form-input" style={{ width: 148 }}
                    value={dateTo} onChange={e => setDateTo(e.target.value)}
                  />
                  {(dateFrom || dateTo) && (
                    <button
                      className="btn btn-ghost"
                      style={{ padding: "6px 10px" }}
                      onClick={() => { setDateFrom(""); setDateTo(""); }}
                      title="Rimuovi filtro data"
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: 16 }}>close</span>
                    </button>
                  )}
                </div>
                <div style={{ fontSize: ".85rem", color: "var(--text-muted)", whiteSpace: "nowrap", marginLeft: "auto" }}>
                  {filteredEsercizi.length} / {esercizi.length} esercizi
                </div>
              </div>

              {/* Pill filtro per tipo */}
              <div className="tags-container" style={{ marginBottom: 20 }}>
                <span
                  className={`tag-pill ${typeFilter === null ? "selected" : ""}`}
                  onClick={() => setTypeFilter(null)}
                >
                  Tutti ({esercizi.length})
                </span>
                {Object.entries(TIPO_META).map(([id, meta]) => {
                  const count = typeCounts[Number(id)] || 0;
                  if (!count) return null;
                  return (
                    <span
                      key={id}
                      className={`tag-pill ${typeFilter === Number(id) ? "selected" : ""}`}
                      onClick={() => setTypeFilter(typeFilter === Number(id) ? null : Number(id))}
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: 13 }}>{meta.icon}</span>
                      {meta.label} ({count})
                    </span>
                  );
                })}
              </div>

              {/* Tabella esercizi */}
              {filteredEsercizi.length === 0 ? (
                <div style={{ textAlign: "center", padding: "3rem 1rem", color: "var(--text-muted)" }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 44, display: "block", marginBottom: 10 }}>quiz</span>
                  {esercizi.length === 0
                    ? <>Nessun esercizio ancora.<br />Usa il pulsante "Nuovo esercizio" per iniziare.</>
                    : `Nessun risultato per "${exerciseSearch}".`}
                </div>
              ) : (
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th style={{ minWidth: 200 }}>Titolo</th>
                      <th>Tipo</th>
                      <th>Visibilità</th>
                      <th>Tag</th>
                      <th>Data aggiunta</th>
                      <th style={{ textAlign: "right", minWidth: 100 }}>Azioni</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredEsercizi.map(e => (
                      <tr key={e.id}>

                        {/* Titolo cliccabile */}
                        <td style={{ padding: "14px 12px" }}>
                          <div
                            style={{
                              fontWeight: 600, maxWidth: 280,
                              overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                              color: "var(--primary)", cursor: "pointer",
                            }}
                            onClick={() => openEsercizioDetail(e)}
                            title="Visualizza dettaglio"
                          >
                            {e.titolo || <em style={{ color: "var(--text-muted)" }}>Senza titolo</em>}
                          </div>
                          {e.lang && (
                            <div style={{ fontSize: ".72rem", color: "var(--text-muted)", marginTop: 2, display: "flex", alignItems: "center", gap: 3 }}>
                              <span className="material-symbols-outlined" style={{ fontSize: 12 }}>terminal</span>
                              {e.lang}
                            </div>
                          )}
                        </td>

                        <td style={{ padding: "14px 12px" }}><TypeBadge tipo={e.id_tipo_domanda} /></td>
                        <td style={{ padding: "14px 12px" }}><VisibilitaBadge tipo={e.tipo} /></td>

                        {/* Tag (max 3, poi +N) */}
                        <td style={{ padding: "14px 12px" }}>
                          <div style={{ display: "flex", flexWrap: "wrap", gap: 4, maxWidth: 220 }}>
                            {(e.tag_nomi || []).slice(0, 3).map((t, i) => (
                              <span key={i} style={{
                                background: "var(--bg-primary)",
                                border: "1px solid var(--border-color)",
                                borderRadius: "999px", padding: "2px 8px",
                                fontSize: ".7rem", fontWeight: 600, whiteSpace: "nowrap",
                              }}>{t}</span>
                            ))}
                            {(e.tag_nomi || []).length > 3 && (
                              <span style={{ fontSize: ".7rem", color: "var(--text-muted)", padding: "2px 4px" }}>
                                +{e.tag_nomi.length - 3}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Data aggiunta */}
                        <td style={{ padding: "14px 12px", whiteSpace: "nowrap", fontSize: ".82rem", color: "var(--text-muted)" }}>
                          {e.data_creazione
                            ? new Date(e.data_creazione).toLocaleDateString("it-IT", { day: "2-digit", month: "2-digit", year: "numeric" })
                            : "—"}
                        </td>

                        {/* Azioni */}
                        <td style={{ padding: "14px 12px" }}>
                          <div style={{ display: "flex", justifyContent: "flex-end", gap: 6 }}>
                            <button
                              className="btn btn-secondary"
                              style={{ padding: "6px 10px" }}
                              title="Modifica"
                              onClick={() => openEditModal(e.id)}
                            >
                              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>edit</span>
                            </button>
                            <button
                              className="btn btn-ghost"
                              style={{ padding: "6px 10px", color: "var(--accent-danger)" }}
                              title="Elimina"
                              onClick={() => confirmDeleteEsercizio(e)}
                            >
                              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>delete</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </CollapsibleSection>



          {/* ══ 4. LIBRERIA IMMAGINI ═════════════════════════════════════════════ */}
          <CollapsibleSection
            title="Immagini"
            badge={`${immagini.length} ${immagini.length === 1 ? "immagine" : "immagini"}${
              immagini.length ? ` · ${immagini.filter(i => !i.uso).length} inutilizzate` : ""}`}
            open={immaginiSectionOpen}
            onToggle={() => setImmaginiSectionOpen(o => !o)}
          >
            <ImageLibrary
              materiaId={materiaId}
              immagini={immagini}
              setImmagini={setImmagini}
              openModal={openModal}
              closeModal={closeModal}
              triggerNotification={triggerNotification}
              onOpenEsercizio={openEditModal}
            />
          </CollapsibleSection>


          {/* ══ 5. GESTIONE RISORSE UTILI ═════════════════════════════════════════ */}
          <CollapsibleSection
            title="Risorse Utili"
            badge={`${risorse.length} ${risorse.length === 1 ? "risorsa" : "risorse"}`}
            open={risorseSectionOpen}
            onToggle={() => setRisorseSectionOpen(o => !o)}
            headerExtra={
              <button className="btn btn-primary" onClick={() => setShowAddRisorsa(o => !o)}>
                <span className="material-symbols-outlined" style={{ fontSize: 18, verticalAlign: "middle", marginRight: 4 }}>add</span>
                Nuova risorsa
              </button>
            }
          >
            <div className="admin-table-card">

              {/* Form aggiunta nuova risorsa */}
              {showAddRisorsa && (
                <div className="practice-creator-box" style={{ marginBottom: 20 }}>
                  <p className="practice-subtitle" style={{ marginBottom: 14 }}>
                    Aggiungi una nuova risorsa utile per questo corso (es. materiale di approfondimento, dispense, link).
                  </p>
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    <input
                      className="form-input"
                      placeholder="Titolo della risorsa..."
                      value={newRisorsaTitolo}
                      onChange={e => setNewRisorsaTitolo(e.target.value)}
                    />
                    <textarea
                      className="form-input"
                      placeholder="Contenuto (HTML supportato)..."
                      rows={6}
                      style={{ resize: "vertical", fontFamily: "inherit" }}
                      value={newRisorsaContenuto}
                      onChange={e => setNewRisorsaContenuto(e.target.value)}
                    />
                    <div style={{ display: "flex", gap: 8 }}>
                      <button
                        className="btn btn-primary"
                        onClick={handleAddRisorsa}
                        disabled={!newRisorsaTitolo.trim() || !newRisorsaContenuto.trim() || savingRisorsa}
                      >
                        <span className="material-symbols-outlined" style={{ fontSize: 16, verticalAlign: "middle", marginRight: 4 }}>check</span>
                        {savingRisorsa ? "Salvataggio..." : "Salva risorsa"}
                      </button>
                      <button
                        className="btn btn-ghost"
                        onClick={() => { setShowAddRisorsa(false); setNewRisorsaTitolo(""); setNewRisorsaContenuto(""); }}
                      >
                        Annulla
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Toolbar ricerca */}
              {risorse.length > 0 && (
                <div className="admin-toolbar" style={{ flexWrap: "wrap", gap: 12 }}>
                  <div className="admin-search">
                    <input
                      className="form-input"
                      placeholder="Cerca per titolo o contenuto..."
                      value={risorsaSearch}
                      onChange={e => setRisorsaSearch(e.target.value)}
                    />
                  </div>
                  <div style={{ fontSize: ".85rem", color: "var(--text-muted)", whiteSpace: "nowrap", marginLeft: "auto" }}>
                    {filteredRisorse.length} / {risorse.length} risorse
                  </div>
                </div>
              )}

              {/* Tabella risorse utili */}
              {filteredRisorse.length === 0 ? (
                <div style={{ textAlign: "center", padding: "3rem 1rem", color: "var(--text-muted)" }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 44, display: "block", marginBottom: 10 }}>menu_book</span>
                  {risorse.length === 0
                    ? <>Nessuna risorsa pubblicata.<br />Usa il pulsante "Nuova risorsa" per iniziare.</>
                    : `Nessun risultato per "${risorsaSearch}".`}
                </div>
              ) : (
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th style={{ minWidth: 200 }}>Titolo</th>
                      <th>Anteprima contenuto</th>
                      <th style={{ textAlign: "right", minWidth: 100 }}>Azioni</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRisorse.map(ris => (
                      editingRisorsaId === ris.id ? (
                        /* Modalità modifica inline */
                        <tr key={ris.id}>
                          <td colSpan={3} style={{ padding: "14px 12px" }}>
                            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                              <input
                                className="form-input"
                                value={editingRisorsaTitolo}
                                onChange={e => setEditingRisorsaTitolo(e.target.value)}
                                autoFocus
                              />
                              <textarea
                                className="form-input"
                                rows={6}
                                style={{ resize: "vertical", fontFamily: "inherit" }}
                                value={editingRisorsaContenuto}
                                onChange={e => setEditingRisorsaContenuto(e.target.value)}
                                onKeyDown={e => { if (e.key === "Escape") setEditingRisorsaId(null); }}
                              />
                              <div style={{ display: "flex", gap: 8 }}>
                                <button
                                  className="btn btn-primary"
                                  onClick={() => handleSaveRisorsa(ris.id)}
                                  disabled={!editingRisorsaTitolo.trim() || !editingRisorsaContenuto.trim()}
                                >
                                  <span className="material-symbols-outlined" style={{ fontSize: 16, verticalAlign: "middle", marginRight: 4 }}>check</span>
                                  Salva
                                </button>
                                <button className="btn btn-ghost" onClick={() => setEditingRisorsaId(null)}>
                                  <span className="material-symbols-outlined" style={{ fontSize: 16, verticalAlign: "middle", marginRight: 4 }}>close</span>
                                  Annulla
                                </button>
                              </div>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        /* Riga standard */
                        <tr key={ris.id}>

                          {/* Titolo cliccabile */}
                          <td style={{ padding: "14px 12px" }}>
                            <div
                              style={{
                                fontWeight: 600, maxWidth: 240,
                                overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                                color: "var(--primary)", cursor: "pointer",
                              }}
                              onClick={() => openRisorsaDetail(ris)}
                              title="Visualizza dettaglio"
                            >
                              {ris.titolo || <em style={{ color: "var(--text-muted)" }}>Senza titolo</em>}
                            </div>
                          </td>

                          {/* Anteprima contenuto (testo semplice, HTML rimosso) */}
                          <td style={{ padding: "14px 12px", color: "var(--text-muted)", fontSize: ".85rem" }}>
                            <div style={{ maxWidth: 420, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              {stripHtml(ris.contenuto).slice(0, 140) || "—"}
                              {stripHtml(ris.contenuto).length > 140 ? "…" : ""}
                            </div>
                          </td>

                          {/* Azioni */}
                          <td style={{ padding: "14px 12px" }}>
                            <div style={{ display: "flex", justifyContent: "flex-end", gap: 6 }}>
                              <button
                                className="btn btn-secondary"
                                style={{ padding: "6px 10px" }}
                                title="Modifica"
                                onClick={() => startEditRisorsa(ris)}
                              >
                                <span className="material-symbols-outlined" style={{ fontSize: 16 }}>edit</span>
                              </button>
                              <button
                                className="btn btn-ghost"
                                style={{ padding: "6px 10px", color: "var(--accent-danger)" }}
                                title="Elimina"
                                onClick={() => confirmDeleteRisorsa(ris)}
                              >
                                <span className="material-symbols-outlined" style={{ fontSize: 16 }}>delete</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </CollapsibleSection>



        </div>{/* fine dashboard-body */}
      </main>

      {/* ── ExerciseModal ── */}
      {showExerciseModal && (
        <ExerciseModal
          materiaId={materiaId}
          esercizioId={editingEsercizioId}
          tags={tags}
          onClose={closeExerciseModal}
          onSaved={handleExerciseSaved}
        />
      )}


    </>
  );
}

import React, { useState, useEffect, useContext } from "react";
import ModalContext from "../../global_components/modal/ModalContext";
import TriggerNotificationContext from "../../global_components/triggerNotification/TriggerNotificationContext";
import UserProfile, { getUserInfo } from "../../global_components/userProfile/UserProfile";
import Loader from "../../global_components/loader/Loader";

// ─── fetch override ───────────────────────────────────────────────────────────
const originalFetch = window.fetch;
window.fetch = async (...args) => {
  const response = await originalFetch(...args);
  if (response.status === 401) window.location.href = "/login_page/";
  return response;
};

// ─── Sidebar admin ────────────────────────────────────────────────────────────
function AdminSidebar({ active }) {
  const voci = [
    { href: "/admin/",        icon: "dashboard",  label: "Console Admin"   },
    { href: "/admin/utenti/", icon: "group",      label: "Gestione Utenti" },
    { href: "/admin/corsi/",  icon: "school",     label: "Gestione Corsi"  },
    { href: "/admin/",         icon: "arrow_back", label: "Dashboard"       },
  ];
  return (
    <aside className="sidebar">
      <img className="sidebar-brand" />
      <ul className="sidebar-menu">
        {voci.map(v => (
          <li key={v.href} className={`menu-item ${active === v.href ? "active" : ""}`}>
            <a href={v.href}>
              <span className="material-symbols-outlined">{v.icon}</span>
              <span>{v.label}</span>
            </a>
          </li>
        ))}
      </ul>
    </aside>
  );
}

// ─── Badge ruolo ──────────────────────────────────────────────────────────────
function RuoloBadge({ nome_ruolo }) {
  const map = {
    SUPERUSER: { color: "var(--accent-warning)" },
    MANAGER:   { color: "var(--secondary)"      },
    STUDENTE:  { color: "var(--primary)"        },
  };
  const { color } = map[nome_ruolo] ?? { color: "var(--text-muted)" };
  return (
    <span style={{
      background: `color-mix(in srgb, ${color} 13%, transparent)`, color, border: `1px solid color-mix(in srgb, ${color} 27%, transparent)`,
      padding: "2px 8px", borderRadius: "999px", fontSize: ".72rem", fontWeight: 700,
    }}>
      {nome_ruolo}
    </span>
  );
}


// ─────────────────────────────────────────────────────────────────────────────
// COMPONENTE PRINCIPALE
// ─────────────────────────────────────────────────────────────────────────────
export default function App() {
  const { openModal }           = useContext(ModalContext);
  const { triggerNotification } = useContext(TriggerNotificationContext);

  const [theme, setTheme] = useState(() => localStorage.getItem("theme") || "dark");
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  const [user,     setUser]     = useState(null);
  const [corsi,    setCorsi]    = useState([]);
  const [utenti,   setUtenti]   = useState([]); // lista leggera per search manager/permessi
  const [permessi, setPermessi] = useState([]); // tutti i permessi globali
  const [loading,  setLoading]  = useState(true);
  const [search,   setSearch]   = useState("");

  useEffect(() => {
    getUserInfo().then(u => setUser(u));
    Promise.all([
      fetch("/api/admin/corsi").then(r => r.json()),
      fetch("/api/admin/utenti").then(r => r.json()),
      fetch("/api/admin/permessi").then(r => r.json()),
    ])
      .then(([c, u, p]) => { setCorsi(c); setUtenti(u); setPermessi(p); })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  function reloadCorsi() {
    fetch("/api/admin/corsi").then(r => r.json()).then(setCorsi);
  }
  function reloadPermessi() {
    fetch("/api/admin/permessi").then(r => r.json()).then(setPermessi);
  }

  const filteredCorsi = corsi.filter(c =>
    !search || c.nome_materia?.toLowerCase().includes(search.toLowerCase())
  );


  // ══════════════════════════════════════════════════════════════════════════
  // MODALE CREA / MODIFICA CORSO
  // ══════════════════════════════════════════════════════════════════════════
  function openCorsoForm(corso = null) {
    // Componente form interno con stato
    function CorsoForm({ corso, onSaved }) {
      const [form, setForm] = useState({
        nome_materia:               corso?.nome_materia               ?? "",
        descrizione:                corso?.descrizione                ?? "",
        max_esercizi_esercitazione: corso?.max_esercizi_esercitazione ?? 10,
        max_esercizi_esame:         corso?.max_esercizi_esame         ?? 20,
        minuti_per_es_simulazione:  corso?.minuti_per_es_simulazione  ?? 15,
        unipi_restricted: corso?.unipi_restricted ?? 0,
      });
      const [saving, setSaving] = useState(false);
      const [errore, setErrore] = useState("");

      async function handleSave() {
        setErrore("");
        if (!form.nome_materia.trim()) { setErrore("Il nome del corso è obbligatorio."); return; }
        setSaving(true);
        try {
          const url    = corso ? `/api/admin/corsi/${corso.id}` : "/api/admin/corsi";
          const method = corso ? "PUT" : "POST";
          const r      = await fetch(url, {
            method, headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...form,
              max_esercizi_esercitazione: Number(form.max_esercizi_esercitazione),
              max_esercizi_esame:         Number(form.max_esercizi_esame),
              minuti_per_es_simulazione:  Number(form.minuti_per_es_simulazione),
            }),
          });
          const data = await r.json();
          if (!r.ok) { setErrore(data.error); return; }
          onSaved();
        } catch { setErrore("Errore di rete."); }
        finally { setSaving(false); }
      }

      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="form-group">
            <label className="form-label">Nome corso</label>
            <input className="form-input" placeholder="Es: Analisi Matematica"
              value={form.nome_materia}
              onChange={e => setForm(p => ({ ...p, nome_materia: e.target.value }))} />
          </div>
          <div className="form-group">
            <label className="form-label">Descrizione</label>
            <textarea className="form-input" rows={3} placeholder="Descrizione del corso..."
              value={form.descrizione}
              onChange={e => setForm(p => ({ ...p, descrizione: e.target.value }))}
              style={{ resize: "vertical" }} />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Max esercizi per esercitazione</label>
              <input className="form-input" type="number" min={1}
                value={form.max_esercizi_esercitazione}
                onChange={e => setForm(p => ({ ...p, max_esercizi_esercitazione: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Max esercizi per esame</label>
              <input className="form-input" type="number" min={1}
                value={form.max_esercizi_esame}
                onChange={e => setForm(p => ({ ...p, max_esercizi_esame: e.target.value }))} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Minuti per esercizio (simulazione)</label>
              <input className="form-input" type="number" min={1}
                value={form.minuti_per_es_simulazione}
                onChange={e => setForm(p => ({ ...p, minuti_per_es_simulazione: e.target.value }))} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-check">
                <input type="checkbox" className="form-check-input"
                checked={form.unipi_restricted === 1 ? true : false}
                onChange={e => setForm(p => ({ ...p, unipi_restricted: e.target.checked ? 1 : 0 }))} /> Restrizione a dominio @unipi.it
              </label>
            </div>
          </div>
          {errore && (
            <div style={{
              background: "color-mix(in srgb, var(--accent-danger) 9%, transparent)", border: "1px solid color-mix(in srgb, var(--accent-danger) 27%, transparent)",
              borderLeft: "4px solid var(--accent-danger)", borderRadius: "var(--radius-sm)",
              padding: "8px 12px", color: "var(--accent-danger)", fontSize: ".88rem",
            }}>{errore}</div>
          )}
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? "Salvataggio..." : corso ? "Salva modifiche" : "Crea corso"}
          </button>
        </div>
      );
    }

    openModal({
      title: corso ? `Modifica — ${corso.nome_materia}` : "Nuovo corso",
      content: (
        <CorsoForm
          corso={corso}
          onSaved={() => {
            reloadCorsi();
            triggerNotification(
              corso ? "Corso aggiornato" : "Corso creato",
              "Operazione completata.", "success"
            );
          }}
        />
      ),
      confirmText: "Chiudi",
      cancelText: null,
      style: "normal",
      max_width: "42rem",
    });
  }


  // ══════════════════════════════════════════════════════════════════════════
  // MODALE GESTIONE MANAGER DI UN CORSO
  // ══════════════════════════════════════════════════════════════════════════
  function openManagerModal(corso) {
    function ManagerContent({ corso, utenti, onChanged }) {
      const [managers,    setManagers]    = useState(corso.managers ?? []);
      const [searchUser,  setSearchUser]  = useState("");
      const [selectedUid, setSelectedUid] = useState("");
      const [saving,      setSaving]      = useState(false);
      const [errore,      setErrore]      = useState("");

      const utentiFiltrati = utenti.filter(u => {
        if (!searchUser) return true;
        const q = searchUser.toLowerCase();
        return u.nome?.toLowerCase().includes(q) ||
               u.cognome?.toLowerCase().includes(q) ||
               u.email?.toLowerCase().includes(q);
      }).filter(u => !managers.some(m => m.id_utente === u.id));

      async function handleAggiungi() {
        if (!selectedUid) { setErrore("Seleziona un utente."); return; }
        setErrore("");
        setSaving(true);
        try {
          const r    = await fetch(`/api/admin/corsi/${corso.id}/manager`, {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id_utente: Number(selectedUid) }),
          });
          const data = await r.json();
          if (!r.ok) { setErrore(data.error); return; }
          const nuovoManager = utenti.find(u => u.id === Number(selectedUid));
          setManagers(prev => [...prev, {
            permesso_id: data.id, id_utente: nuovoManager.id,
            nome: nuovoManager.nome, cognome: nuovoManager.cognome, email: nuovoManager.email,
            id_materia: corso.id,
          }]);
          setSelectedUid("");
          setSearchUser("");
          onChanged();
        } catch { setErrore("Errore di rete."); }
        finally { setSaving(false); }
      }

      async function handleRimuovi(manager) {
        try {
          const r = await fetch(`/api/admin/permessi/${manager.permesso_id}`, { method: "DELETE" });
          if (!r.ok) { const d = await r.json(); setErrore(d.error); return; }
          setManagers(prev => prev.filter(m => m.permesso_id !== manager.permesso_id));
          onChanged();
        } catch { setErrore("Errore di rete."); }
      }

      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>

          {/* Manager attuali */}
          <div>
            <div style={{ fontWeight: 700, marginBottom: 10 }}>Manager attuali</div>
            {managers.length === 0 ? (
              <div style={{ color: "var(--text-muted)", fontSize: ".88rem" }}>Nessun manager assegnato.</div>
            ) : (
              <div className="admin-recent-list" style={{ gap: 8 }}>
                {managers.map(m => (
                  <div className="admin-recent-item" key={m.permesso_id}>
                    <div>
                      <div className="admin-recent-title">{m.nome} {m.cognome}</div>
                      <div className="admin-recent-subtitle">{m.email}</div>
                    </div>
                    <button
                      className="btn btn-ghost"
                      style={{ padding: "5px 8px", color: "var(--accent-danger)" }}
                      onClick={() => handleRimuovi(m)}
                      title="Rimuovi manager"
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: 17 }}>person_remove</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Aggiungi manager */}
          <div style={{
            border: "1px solid var(--border-color)", borderRadius: "var(--radius-md)",
            padding: "14px", background: "var(--bg-primary)",
          }}>
            <div style={{ fontWeight: 700, marginBottom: 10 }}>Aggiungi manager</div>
            <input
              className="form-input" style={{ marginBottom: 10 }}
              placeholder="Cerca per nome, cognome o email..."
              value={searchUser}
              onChange={e => { setSearchUser(e.target.value); setSelectedUid(""); }}
            />
            {searchUser && (
              <div style={{
                border: "1px solid var(--border-color)", borderRadius: "var(--radius-sm)",
                maxHeight: 180, overflowY: "auto", marginBottom: 10,
                background: "var(--bg-secondary)",
              }}>
                {utentiFiltrati.length === 0 ? (
                  <div style={{ padding: "10px 12px", color: "var(--text-muted)", fontSize: ".85rem" }}>
                    Nessun utente trovato (o già manager).
                  </div>
                ) : utentiFiltrati.map(u => (
                  <div
                    key={u.id}
                    onClick={() => { setSelectedUid(String(u.id)); setSearchUser(`${u.nome} ${u.cognome} — ${u.email}`); }}
                    style={{
                      padding: "9px 12px", cursor: "pointer", fontSize: ".88rem",
                      background: selectedUid === String(u.id) ? "var(--primary-light)" : "transparent",
                      borderBottom: "1px solid var(--border-color)",
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = "var(--primary-light)"}
                    onMouseLeave={e => e.currentTarget.style.background = selectedUid === String(u.id) ? "var(--primary-light)" : "transparent"}
                  >
                    <strong>{u.nome} {u.cognome}</strong>
                    <span style={{ color: "var(--text-muted)", marginLeft: 6 }}>{u.email}</span>
                  </div>
                ))}
              </div>
            )}
            {errore && (
              <div style={{
                background: "color-mix(in srgb, var(--accent-danger) 9%, transparent)", border: "1px solid color-mix(in srgb, var(--accent-danger) 27%, transparent)",
                borderLeft: "4px solid var(--accent-danger)", borderRadius: "var(--radius-sm)",
                padding: "7px 12px", color: "var(--accent-danger)", fontSize: ".85rem", marginBottom: 10,
              }}>{errore}</div>
            )}
            <button
              className="btn btn-primary"
              onClick={handleAggiungi}
              disabled={!selectedUid || saving}
              style={{ width: "100%" }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: 17, verticalAlign: "middle", marginRight: 4 }}>person_add</span>
              {saving ? "Aggiunta..." : "Assegna come manager"}
            </button>
          </div>
        </div>
      );
    }

    openModal({
      title: `Manager — ${corso.nome_materia}`,
      content: (
        <ManagerContent
          corso={corso} utenti={utenti}
          onChanged={reloadCorsi}
        />
      ),
      confirmText: "Chiudi",
      cancelText: null,
      style: "normal",
      max_width: "44rem",
    });
  }


  // ══════════════════════════════════════════════════════════════════════════
  // ELIMINA CORSO
  // ══════════════════════════════════════════════════════════════════════════
  function confirmDeleteCorso(corso) {
    openModal({
      title: "Elimina corso",
      content: (
        <>
          Sei sicuro di voler eliminare <strong>"{corso.nome_materia}"</strong>?
          {(corso.num_esercizi > 0) && (
            <><br /><span style={{ color: "var(--accent-danger)", fontSize: ".9rem" }}>
              Il corso contiene {corso.num_esercizi} esercizi che verranno eliminati.
            </span></>
          )}
        </>
      ),
      confirmText: "Elimina",
      cancelText: "Annulla",
      style: "warning",
      onConfirm: async () => {
        try {
          const r = await fetch(`/api/admin/corsi/${corso.id}`, { method: "DELETE" });
          const d = await r.json();
          if (!r.ok) { triggerNotification("Errore", d.error, "error"); return; }
          setCorsi(prev => prev.filter(c => c.id !== corso.id));
          triggerNotification("Corso eliminato", `"${corso.nome_materia}" rimosso.`, "success");
        } catch { triggerNotification("Errore", "Errore di rete.", "error"); }
      },
    });
  }


  // ══════════════════════════════════════════════════════════════════════════
  // SEZIONE PERMESSI GLOBALI
  // ══════════════════════════════════════════════════════════════════════════

  // Form assegna ruolo globale (SUPERUSER)
  const [permForm,       setPermForm]       = useState({ id_utente: "", id_ruolo: "3", id_materia: "" });
  const [permSearch,     setPermSearch]     = useState("");
  const [permSelectedUid,setPermSelectedUid]= useState("");
  const [savingPerm,     setSavingPerm]     = useState(false);
  const [permErrore,     setPermErrore]     = useState("");

  const utentiPermFiltrati = utenti.filter(u => {
    if (!permSearch) return true;
    const q = permSearch.toLowerCase();
    return u.nome?.toLowerCase().includes(q) || u.cognome?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q);
  });

  async function handleAssegnaPermesso() {
    if (!permSelectedUid) { setPermErrore("Seleziona un utente."); return; }
    setPermErrore("");
    setSavingPerm(true);
    try {
      const r = await fetch("/api/admin/permessi", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id_utente: Number(permSelectedUid),
          id_ruolo:  Number(permForm.id_ruolo),
          id_materia: permForm.id_materia || null,
        }),
      });
      const data = await r.json();
      if (!r.ok) { setPermErrore(data.error); return; }
      reloadPermessi();
      setPermForm({ id_utente: "", id_ruolo: "3", id_materia: "" });
      setPermSearch(""); setPermSelectedUid("");
      triggerNotification("Permesso assegnato", "Ruolo aggiornato.", "success");
    } catch { setPermErrore("Errore di rete."); }
    finally { setSavingPerm(false); }
  }

  async function handleRevokaPermesso(p) {
    openModal({
      title: "Revoca permesso",
      content: <>Revocare il ruolo <strong>{p.nome_ruolo}</strong> a <strong>{p.nome} {p.cognome}</strong>?</>,
      confirmText: "Revoca",
      cancelText: "Annulla",
      style: "warning",
      onConfirm: async () => {
        try {
          const r = await fetch(`/api/admin/permessi/${p.id}`, { method: "DELETE" });
          if (!r.ok) { const d = await r.json(); triggerNotification("Errore", d.error, "error"); return; }
          setPermessi(prev => prev.filter(x => x.id !== p.id));
          triggerNotification("Permesso revocato", "Ruolo rimosso.", "success");
        } catch { triggerNotification("Errore", "Errore di rete.", "error"); }
      },
    });
  }

  // Permessi filtrati per tipo (SUPERUSER e MANAGER globali)
  const superuserPermessi = permessi.filter(p => p.id_ruolo === 3);


  // ─────────────────────────────────────────────────────────────────────────────
  if (loading) return <Loader />;

  return (
    <>
      <AdminSidebar active="../admin/corsi/" />

      <main className="main-content">
        <header className="navbar">
          <div className="nav-left">
            <a href="/admin/" style={{ color: "var(--text-muted)", display: "flex", alignItems: "center", gap: 4, textDecoration: "none" }}>
              <span className="material-symbols-outlined" style={{ fontSize: 20 }}>arrow_back</span>
            </a>
            <span style={{ fontWeight: 700, fontSize: "1.05rem", color: "var(--text-secondary)" }}>
              Gestione Corsi e Permessi
            </span>
          </div>
          <div className="nav-right">
            <button className="theme-toggle-btn" onClick={() => setTheme(t => t === "dark" ? "light" : "dark")}>
              <span className="material-symbols-outlined">{theme === "dark" ? "light_mode" : "dark_mode"}</span>
            </button>
            <UserProfile />
          </div>
        </header>

        <div className="dashboard-body">

          {/* ── Banner ── */}
          <div style={{
            background: "linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%)",
            borderRadius: "var(--radius-lg)", padding: "clamp(1.5rem,4vw,2rem)",
            color: "#fff", display: "flex", justifyContent: "space-between",
            alignItems: "center", gap: "1.5rem", flexWrap: "wrap", boxShadow: "var(--shadow-lg)",
          }}>
            <div>
              <h1 style={{ fontSize: "clamp(1.3rem,3vw,1.7rem)", fontWeight: 800, letterSpacing: "-.5px", marginBottom: 6 }}>
                Gestione Corsi
              </h1>
              <p style={{ opacity: .85, fontSize: ".92rem" }}>
                Crea, modifica ed elimina corsi. Assegna manager e gestisci i permessi globali.
              </p>
            </div>
            <div style={{ display: "flex", gap: 14 }}>
              {[
                { label: "Corsi",    value: corsi.length },
                { label: "Manager",  value: permessi.filter(p => p.id_ruolo === 2).length },
                { label: "Superuser",value: superuserPermessi.length },
              ].map(({ label, value }) => (
                <div key={label} style={{
                  background: "rgba(255,255,255,.12)", backdropFilter: "blur(8px)",
                  border: "1px solid rgba(255,255,255,.15)", borderRadius: "var(--radius-md)",
                  padding: "10px 18px", textAlign: "center",
                }}>
                  <span style={{ fontSize: "clamp(1.2rem,3vw,1.5rem)", fontWeight: 800, display: "block" }}>{value}</span>
                  <span style={{ fontSize: ".68rem", textTransform: "uppercase", letterSpacing: ".5px", opacity: .8 }}>{label}</span>
                </div>
              ))}
            </div>
          </div>


          {/* ══ SEZIONE CORSI ══════════════════════════════════════════════ */}
          <div>
            <div className="section-header">
              <h2 className="section-title">Tutti i corsi</h2>
              <button className="btn btn-primary" onClick={() => openCorsoForm()}>
                <span className="material-symbols-outlined" style={{ fontSize: 18, verticalAlign: "middle", marginRight: 4 }}>add</span>
                Nuovo corso
              </button>
            </div>

            <div className="admin-table-card">
              <div className="admin-toolbar">
                <div className="admin-search">
                  <input placeholder="Cerca corso..." value={search} onChange={e => setSearch(e.target.value)} />
                </div>
                <span style={{ fontSize: ".85rem", color: "var(--text-muted)", whiteSpace: "nowrap" }}>
                  {filteredCorsi.length} / {corsi.length} corsi
                </span>
              </div>

              {filteredCorsi.length === 0 ? (
                <div style={{ textAlign: "center", padding: "2.5rem", color: "var(--text-muted)" }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 40, display: "block", marginBottom: 8 }}>school</span>
                  {corsi.length === 0 ? "Nessun corso ancora. Creane uno!" : `Nessun risultato per "${search}".`}
                </div>
              ) : (
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th style={{ minWidth: 200 }}>Corso</th>
                      <th>Esercizi</th>
                      <th>Tag</th>
                      <th>Max esercit.</th>
                      <th>Max esame</th>
                      <th>Min/es. sim.</th>
                      <th>Manager</th>
                      <th style={{ textAlign: "right" }}>Azioni</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCorsi.map(c => (
                      <tr key={c.id}>
                        <td style={{ padding: "13px 12px" }}>
                          <div style={{ fontWeight: 700 }}>{c.nome_materia}</div>
                          {c.descrizione && (
                            <div style={{
                              fontSize: ".78rem", color: "var(--text-muted)",
                              maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                            }}>{c.descrizione}</div>
                          )}
                        </td>
                        <td style={{ padding: "13px 12px" }}>{c.num_esercizi}</td>
                        <td style={{ padding: "13px 12px" }}>{c.num_tag}</td>
                        <td style={{ padding: "13px 12px" }}>{c.max_esercizi_esercitazione}</td>
                        <td style={{ padding: "13px 12px" }}>{c.max_esercizi_esame}</td>
                        <td style={{ padding: "13px 12px" }}>{c.minuti_per_es_simulazione}</td>
                        <td style={{ padding: "13px 12px" }}>
                          <div style={{ display: "flex", flexWrap: "wrap", gap: 4, maxWidth: 180 }}>
                            {c.managers?.length ? c.managers.map(m => (
                              <span key={m.permesso_id} style={{
                                background: "var(--bg-primary)", border: "1px solid var(--border-color)",
                                borderRadius: "999px", padding: "2px 8px", fontSize: ".72rem", fontWeight: 600, whiteSpace: "nowrap",
                              }}>
                                {m.nome} {m.cognome}
                              </span>
                            )) : <span style={{ fontSize: ".78rem", color: "var(--text-muted)" }}>Nessuno</span>}
                          </div>
                        </td>
                        <td style={{ padding: "13px 12px" }}>
                          <div style={{ display: "flex", justifyContent: "flex-end", gap: 6, flexWrap: "wrap" }}>
                            <button className="btn btn-secondary" style={{ padding: "5px 10px", fontSize: ".8rem" }}
                              onClick={() => openManagerModal(c)} title="Gestisci manager">
                              <span className="material-symbols-outlined" style={{ fontSize: 15, verticalAlign: "middle", marginRight: 3 }}>manage_accounts</span>
                              Manager
                            </button>
                            <button className="btn btn-secondary" style={{ padding: "5px 10px" }}
                              onClick={() => openCorsoForm(c)} title="Modifica">
                              <span className="material-symbols-outlined" style={{ fontSize: 15 }}>edit</span>
                            </button>
                            <button className="btn btn-ghost" style={{ padding: "5px 10px", color: "var(--accent-danger)" }}
                              onClick={() => confirmDeleteCorso(c)} title="Elimina">
                              <span className="material-symbols-outlined" style={{ fontSize: 15 }}>delete</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>


          {/* ══ SEZIONE PERMESSI GLOBALI ════════════════════════════════════ */}
          <div>
            <div className="section-header">
              <h2 className="section-title">Permessi e ruoli globali</h2>
            </div>

            <div className="practice-creator-box">
              <p className="practice-subtitle" style={{ marginBottom: 20 }}>
                Assegna il ruolo di <strong>Superuser</strong> a un utente per dargli accesso completo alla console di amministrazione.
                Per il ruolo di <strong>Manager</strong> di un corso specifico, usa il pulsante "Manager" nella tabella sopra.
              </p>

              {/* Form assegna ruolo */}
              <div style={{
                border: "1px solid var(--border-color)", borderRadius: "var(--radius-md)",
                padding: "16px", background: "var(--bg-primary)", marginBottom: 20,
              }}>
                <div style={{ fontWeight: 700, marginBottom: 12 }}>Assegna ruolo globale</div>

                <div className="form-row" style={{ marginBottom: 12 }}>
                  <div className="form-group" style={{ flex: 2 }}>
                    <label className="form-label">Cerca utente</label>
                    <input
                      className="form-input"
                      placeholder="Nome, cognome o email..."
                      value={permSearch}
                      onChange={e => { setPermSearch(e.target.value); setPermSelectedUid(""); }}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Ruolo</label>
                    <select className="form-input" value={permForm.id_ruolo}
                      onChange={e => setPermForm(p => ({ ...p, id_ruolo: e.target.value }))}>
                      <option value="3">Superuser</option>
                    </select>
                  </div>
                </div>

                {/* Risultati ricerca utenti */}
                {permSearch && (
                  <div style={{
                    border: "1px solid var(--border-color)", borderRadius: "var(--radius-sm)",
                    maxHeight: 180, overflowY: "auto", marginBottom: 12,
                    background: "var(--bg-secondary)",
                  }}>
                    {utentiPermFiltrati.length === 0 ? (
                      <div style={{ padding: "10px 12px", color: "var(--text-muted)", fontSize: ".85rem" }}>Nessun utente trovato.</div>
                    ) : utentiPermFiltrati.map(u => (
                      <div
                        key={u.id}
                        onClick={() => { setPermSelectedUid(String(u.id)); setPermSearch(`${u.nome} ${u.cognome} — ${u.email}`); }}
                        style={{
                          padding: "9px 12px", cursor: "pointer", fontSize: ".88rem",
                          background: permSelectedUid === String(u.id) ? "var(--primary-light)" : "transparent",
                          borderBottom: "1px solid var(--border-color)",
                        }}
                        onMouseEnter={e => e.currentTarget.style.background = "var(--primary-light)"}
                        onMouseLeave={e => e.currentTarget.style.background = permSelectedUid === String(u.id) ? "var(--primary-light)" : "transparent"}
                      >
                        <strong>{u.nome} {u.cognome}</strong>
                        <span style={{ color: "var(--text-muted)", marginLeft: 6 }}>{u.email}</span>
                      </div>
                    ))}
                  </div>
                )}

                {permErrore && (
                  <div style={{
                    background: "color-mix(in srgb, var(--accent-danger) 9%, transparent)", border: "1px solid color-mix(in srgb, var(--accent-danger) 27%, transparent)",
                    borderLeft: "4px solid var(--accent-danger)", borderRadius: "var(--radius-sm)",
                    padding: "7px 12px", color: "var(--accent-danger)", fontSize: ".85rem", marginBottom: 12,
                  }}>{permErrore}</div>
                )}

                <button
                  className="btn btn-primary"
                  onClick={handleAssegnaPermesso}
                  disabled={!permSelectedUid || savingPerm}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: 17, verticalAlign: "middle", marginRight: 4 }}>
                    admin_panel_settings
                  </span>
                  {savingPerm ? "Assegnazione..." : "Assegna ruolo"}
                </button>
              </div>

              {/* Lista superuser attuali */}
              <div style={{ fontWeight: 700, marginBottom: 10 }}>
                Superuser attuali ({superuserPermessi.length})
              </div>
              {superuserPermessi.length === 0 ? (
                <div style={{ color: "var(--text-muted)", fontSize: ".88rem" }}>Nessun superuser oltre a te.</div>
              ) : (
                <div className="admin-recent-list" style={{ gap: 10 }}>
                  {superuserPermessi.map(p => (
                    <div className="admin-recent-item" key={p.id}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div style={{
                          width: 34, height: 34, borderRadius: "50%",
                          background: "var(--primary-light)", color: "var(--primary)",
                          display: "flex", alignItems: "center", justifyContent: "center",
                          fontWeight: 800, fontSize: ".9rem", flexShrink: 0,
                        }}>
                          {(p.nome?.[0] ?? "") + (p.cognome?.[0] ?? "")}
                        </div>
                        <div>
                          <div className="admin-recent-title">{p.nome} {p.cognome}</div>
                          <div className="admin-recent-subtitle">{p.email}</div>
                        </div>
                        <RuoloBadge nome_ruolo={p.nome_ruolo} />
                      </div>
                      <button
                        className="btn btn-ghost"
                        style={{ padding: "5px 8px", color: "var(--accent-danger)", flexShrink: 0 }}
                        onClick={() => handleRevokaPermesso(p)}
                        title="Revoca permesso"
                      >
                        <span className="material-symbols-outlined" style={{ fontSize: 17 }}>remove_moderator</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

        </div>
      </main>
    </>
  );
}

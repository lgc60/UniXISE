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

// ─── helpers ──────────────────────────────────────────────────────────────────
function formattaData(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("it-IT", { day: "2-digit", month: "2-digit", year: "numeric" });
}
function formattaDataOra(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("it-IT", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function RuoloBadge({ nome_ruolo }) {
  const map = {
    SUPERUSER: { color: "var(--accent-warning)"  },
    MANAGER:   { color: "var(--secondary)"       },
    STUDENTE:  { color: "var(--primary)"         },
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

  const [user,    setUser]    = useState(null);
  const [utenti,  setUtenti]  = useState([]);
  const [corsi,   setCorsi]   = useState([]); // per il select corso nei punti
  const [loading, setLoading] = useState(true);
  const [search,  setSearch]  = useState("");

  useEffect(() => {
    getUserInfo().then(u => setUser(u));
    Promise.all([
      fetch("/api/admin/utenti").then(r => r.json()),
      fetch("/api/admin/corsi").then(r => r.json()),
    ])
      .then(([u, c]) => { setUtenti(u); setCorsi(c); })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  // ── Filtro ricerca ─────────────────────────────────────────────────────────
  const filteredUtenti = utenti.filter(u => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      u.nome?.toLowerCase().includes(q) ||
      u.cognome?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q)
    );
  });


  // ── Modale gestione utente (punti + storico) ───────────────────────────────
  function openGestioneUtente(utente) {
    // Componente interno con stato proprio
    function GestionePuntiContent({ utente, corsi, onPuntiSaved }) {
      const [puntiForm, setPuntiForm] = useState({
        tipo: "AGGIUNTA", denominazione_evento: "", punti: "", id_materia: "",
      });
      const [storico,      setStorico]      = useState(null);
      const [loadingStore, setLoadingStore] = useState(true);
      const [saving,       setSaving]       = useState(false);
      const [errore,       setErrore]       = useState("");

      useEffect(() => {
        fetch(`/api/admin/utenti/${utente.id}/storico`)
          .then(r => r.json())
          .then(setStorico)
          .catch(() => setStorico([]))
          .finally(() => setLoadingStore(false));
      }, []);

      async function handleAssegna() {
        setErrore("");
        if (!puntiForm.denominazione_evento.trim()) { setErrore("Descrizione obbligatoria."); return; }
        if (!puntiForm.punti || Number(puntiForm.punti) <= 0) { setErrore("Inserisci un numero di punti positivo."); return; }
        setSaving(true);
        try {
          const r = await fetch(`/api/admin/utenti/${utente.id}/punti`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              tipo: puntiForm.tipo,
              denominazione_evento: puntiForm.denominazione_evento.trim(),
              punti: Number(puntiForm.punti),
              id_materia: puntiForm.id_materia || null,
            }),
          });
          const data = await r.json();
          if (!r.ok) { setErrore(data.error); return; }
          onPuntiSaved();
          // Ricarica storico
          fetch(`/api/admin/utenti/${utente.id}/storico`).then(r => r.json()).then(setStorico);
          setPuntiForm({ tipo: "AGGIUNTA", denominazione_evento: "", punti: "", id_materia: "" });
        } catch { setErrore("Errore di rete."); }
        finally { setSaving(false); }
      }

      const saldoAttuale = (storico ?? []).reduce((acc, s) =>
        s.tipo === "AGGIUNTA" ? acc + Number(s.punti) : acc - Number(s.punti), 0
      );

      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>

          {/* Header utente */}
          <div style={{
            background: "var(--bg-primary)", border: "1px solid var(--border-color)",
            borderRadius: "var(--radius-md)", padding: "14px 16px",
            display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap",
          }}>
            <div style={{
              width: 44, height: 44, borderRadius: "50%",
              background: "var(--primary-light)", color: "var(--primary)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontWeight: 800, fontSize: "1.1rem", flexShrink: 0,
            }}>
              {(utente.nome?.[0] ?? "") + (utente.cognome?.[0] ?? "")}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 700 }}>{utente.nome} {utente.cognome}</div>
              <div style={{ fontSize: ".82rem", color: "var(--text-muted)" }}>{utente.email}</div>
            </div>
            <div style={{ marginLeft: "auto", textAlign: "right" }}>
              <div style={{ fontSize: "1.4rem", fontWeight: 800, color: "var(--primary)" }}>
                {saldoAttuale} pt
              </div>
              <div style={{ fontSize: ".72rem", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: ".5px" }}>
                saldo attuale
              </div>
            </div>
          </div>

          {/* Ruoli */}
          {utente.permessi?.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {utente.permessi.map(p => (
                <span key={p.id} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                  <RuoloBadge nome_ruolo={p.nome_ruolo} />
                  {p.nome_materia && (
                    <span style={{ fontSize: ".72rem", color: "var(--text-muted)" }}>({p.nome_materia})</span>
                  )}
                </span>
              ))}
            </div>
          )}

          {/* Form assegna/rimuovi punti */}
          <div style={{
            border: "1px solid var(--border-color)", borderRadius: "var(--radius-md)",
            padding: "16px", background: "var(--bg-primary)",
          }}>
            <div style={{ fontWeight: 700, marginBottom: 14, display: "flex", alignItems: "center", gap: 6 }}>
              <span className="material-symbols-outlined" style={{ fontSize: 18, color: "var(--primary)" }}>stars</span>
              Assegna / rimuovi punti
            </div>

            <div className="form-row" style={{ marginBottom: 12 }}>
              <div className="form-group">
                <label className="form-label">Operazione</label>
                <select className="form-input" value={puntiForm.tipo}
                  onChange={e => setPuntiForm(p => ({ ...p, tipo: e.target.value }))}>
                  <option value="AGGIUNTA">➕ Aggiunta punti</option>
                  <option value="RIMOZIONE">➖ Rimozione punti</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Punti</label>
                <input className="form-input" type="number" min={1} placeholder="Es: 50"
                  value={puntiForm.punti}
                  onChange={e => setPuntiForm(p => ({ ...p, punti: e.target.value }))} />
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: 12 }}>
              <label className="form-label">Descrizione evento</label>
              <input className="form-input" placeholder="Es: Bonus partecipazione, Penalità..."
                value={puntiForm.denominazione_evento}
                onChange={e => setPuntiForm(p => ({ ...p, denominazione_evento: e.target.value }))} />
            </div>

            <div className="form-group" style={{ marginBottom: 14 }}>
              <label className="form-label">Corso (opzionale)</label>
              <select className="form-input" value={puntiForm.id_materia}
                onChange={e => setPuntiForm(p => ({ ...p, id_materia: e.target.value }))}>
                <option value="">— Nessun corso specifico —</option>
                {corsi.map(c => <option key={c.id} value={c.id}>{c.nome_materia}</option>)}
              </select>
            </div>

            {errore && (
              <div style={{
                background: "color-mix(in srgb, var(--accent-danger) 9%, transparent)", border: "1px solid color-mix(in srgb, var(--accent-danger) 27%, transparent)",
                borderLeft: "4px solid var(--accent-danger)", borderRadius: "var(--radius-sm)",
                padding: "8px 12px", color: "var(--accent-danger)", fontSize: ".88rem", marginBottom: 12,
              }}>{errore}</div>
            )}

            <button className="btn btn-primary" onClick={handleAssegna} disabled={saving} style={{ width: "100%" }}>
              {saving ? "Salvataggio..." : "Conferma operazione"}
            </button>
          </div>

          {/* Storico punti */}
          <div>
            <div style={{ fontWeight: 700, marginBottom: 10, display: "flex", alignItems: "center", gap: 6 }}>
              <span className="material-symbols-outlined" style={{ fontSize: 18, color: "var(--primary)" }}>history</span>
              Storico punti
            </div>
            {loadingStore ? (
              <div style={{ color: "var(--text-muted)", fontSize: ".88rem", padding: "8px 0" }}>Caricamento...</div>
            ) : (storico?.length === 0) ? (
              <div style={{ color: "var(--text-muted)", fontSize: ".88rem" }}>Nessuna operazione ancora.</div>
            ) : (
              <div style={{ maxHeight: 240, overflowY: "auto" }}>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Evento</th>
                      <th>Corso</th>
                      <th>Punti</th>
                      <th>Data</th>
                    </tr>
                  </thead>
                  <tbody>
                    {storico.map(s => (
                      <tr key={s.id}>
                        <td style={{ maxWidth: 180, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {s.denominazione_evento}
                        </td>
                        <td style={{ fontSize: ".8rem", color: "var(--text-muted)" }}>{s.nome_materia || "—"}</td>
                        <td style={{ fontWeight: 800, color: s.tipo === "AGGIUNTA" ? "var(--accent-success)" : "var(--accent-danger)" }}>
                          {s.tipo === "AGGIUNTA" ? "+" : "−"}{s.punti}
                        </td>
                        <td style={{ fontSize: ".78rem", color: "var(--text-muted)", whiteSpace: "nowrap" }}>
                          {formattaDataOra(s.data_ora_operazione)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      );
    }

    openModal({
      title: `${utente.nome} ${utente.cognome}`,
      content: (
        <GestionePuntiContent
          utente={utente}
          corsi={corsi}
          onPuntiSaved={() => {
            // Ricarica lista utenti per aggiornare saldo
            fetch("/api/admin/utenti").then(r => r.json()).then(setUtenti);
            triggerNotification("Punti aggiornati", "Operazione registrata.", "success");
          }}
        />
      ),
      confirmText: "Chiudi",
      cancelText: null,
      style: "normal",
      max_width: "48rem",
    });
  }


  // ─────────────────────────────────────────────────────────────────────────────
  if (loading) return <Loader />;

  return (
    <>
      <AdminSidebar active="../admin/utenti/" />

      <main className="main-content">
        <header className="navbar">
          <div className="nav-left">
            <a href="/admin/" style={{ color: "var(--text-muted)", display: "flex", alignItems: "center", gap: 4, textDecoration: "none" }}>
              <span className="material-symbols-outlined" style={{ fontSize: 20 }}>arrow_back</span>
            </a>
            <span style={{ fontWeight: 700, fontSize: "1.05rem", color: "var(--text-secondary)" }}>
              Gestione Utenti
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
                Gestione Utenti
              </h1>
              <p style={{ opacity: .85, fontSize: ".92rem" }}>
                Visualizza tutti gli utenti e gestisci i loro punti. I dati personali non sono modificabili da qui.
              </p>
            </div>
            <div style={{
              background: "rgba(255,255,255,.12)", backdropFilter: "blur(8px)",
              border: "1px solid rgba(255,255,255,.15)", borderRadius: "var(--radius-md)",
              padding: "12px 22px", textAlign: "center",
            }}>
              <span style={{ fontSize: "clamp(1.4rem,3vw,1.8rem)", fontWeight: 800, display: "block" }}>
                {utenti.length}
              </span>
              <span style={{ fontSize: ".68rem", textTransform: "uppercase", letterSpacing: ".5px", opacity: .8 }}>
                utenti totali
              </span>
            </div>
          </div>

          {/* ── Tabella utenti ── */}
          <div>
            <div className="section-header">
              <h2 className="section-title">Tutti gli utenti</h2>
              <span style={{ fontSize: ".85rem", color: "var(--text-muted)" }}>
                {filteredUtenti.length} / {utenti.length}
              </span>
            </div>

            <div className="admin-table-card">
              {/* Search */}
              <div className="admin-toolbar">
                <div className="admin-search">
                  <input
                    placeholder="Cerca per nome, cognome o email..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                  />
                </div>
              </div>

              {filteredUtenti.length === 0 ? (
                <div style={{ textAlign: "center", padding: "2.5rem", color: "var(--text-muted)" }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 40, display: "block", marginBottom: 8 }}>person_off</span>
                  {search ? `Nessun utente trovato per "${search}".` : "Nessun utente registrato."}
                </div>
              ) : (
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Utente</th>
                      <th>Ruoli</th>
                      <th>Punti</th>
                      <th>Esercit.</th>
                      <th>Simul.</th>
                      <th>Registrato il</th>
                      <th style={{ textAlign: "right" }}>Azioni</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUtenti.map(u => (
                      <tr key={u.id}>
                        <td style={{ padding: "13px 12px" }}>
                          <div style={{ fontWeight: 700 }}>{u.nome} {u.cognome}</div>
                          <div style={{ fontSize: ".78rem", color: "var(--text-muted)" }}>{u.email}</div>
                        </td>
                        <td style={{ padding: "13px 12px" }}>
                          <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                            {u.permessi?.length ? u.permessi.map(p => (
                              <RuoloBadge key={p.id} nome_ruolo={p.nome_ruolo} />
                            )) : (
                              <span style={{ fontSize: ".78rem", color: "var(--text-muted)" }}>Studente</span>
                            )}
                          </div>
                        </td>
                        <td style={{ padding: "13px 12px", fontWeight: 700, color: "var(--primary)" }}>
                          {u.punti_saldo ?? 0}
                        </td>
                        <td style={{ padding: "13px 12px", color: "var(--text-muted)" }}>{u.num_esercitazioni}</td>
                        <td style={{ padding: "13px 12px", color: "var(--text-muted)" }}>{u.num_simulazioni}</td>
                        <td style={{ padding: "13px 12px", fontSize: ".82rem", color: "var(--text-muted)", whiteSpace: "nowrap" }}>
                          {formattaData(u.data_registrazione)}
                        </td>
                        <td style={{ padding: "13px 12px", textAlign: "right" }}>
                          <button
                            className="btn btn-secondary"
                            style={{ padding: "6px 14px", fontSize: ".85rem" }}
                            onClick={() => openGestioneUtente(u)}
                          >
                            <span className="material-symbols-outlined" style={{ fontSize: 16, verticalAlign: "middle", marginRight: 4 }}>
                              manage_accounts
                            </span>
                            Gestisci
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

        </div>
      </main>
    </>
  );
}

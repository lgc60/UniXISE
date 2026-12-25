import React, { useState, useEffect, useContext } from "react";
import ModalContext from "../global_components/modal/ModalContext";
import TriggerNotificationContext from "../global_components/triggerNotification/TriggerNotificationContext";

import UserProfile, { getUserInfo } from "../global_components/userProfile/UserProfile";
import Loader from "../global_components/loader/Loader";



// Sovrascrive temporaneamente il fetch nativo
const originalFetch = window.fetch;

window.fetch = async (...args) => {
  const response = await originalFetch(...args);
  
  // Se il server risponde 401 (Non Autorizzato/Sessione scaduta)
  if (response.status === 401) {
    // Reindirizza subito al login
    window.location.href = "/login_page/"; 
  }
  
  return response;
};



// Formatta "2024-05-12T14:30:00" → "12/05/2024"
function formattaData_OnlyData(isoString) {
  if (!isoString) return "—";
  const d = new Date(isoString);
  return d.toLocaleDateString("it-IT", { day: "2-digit", month: "2-digit", year: "numeric" });
}

// Formatta "2024-05-12T14:30:00" → "12/05/2024, 14:30"
function formattaDataOra(isoString) {
  if (!isoString) return "—";
  const d = new Date(isoString);
  return d.toLocaleString("it-IT", {
    day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit"
  });
}

// Restituisce il badge colorato per il ruolo
function RuoloBadge({ ruolo }) {
  const map = {
    SUPERUSER:  { label: "Super Admin",  color: "var(--accent-warning)" },
    ADMIN:      { label: "Admin",        color: "var(--secondary)" },
    STUDENTE:   { label: "Studente",     color: "var(--primary)" },
  };
  const { label, color } = map[ruolo] ?? { label: ruolo, color: "var(--text-muted)" };
  return (
    <span style={{
      backgroundColor: color + "22",
      color,
      padding: "4px 12px",
      borderRadius: "999px",
      fontSize: ".75rem",
      fontWeight: 700,
      border: `1px solid ${color}44`,
      letterSpacing: ".3px",
    }}>
      {label}
    </span>
  );
}



export default function App() {

  const { openModal } = useContext(ModalContext);
  const { triggerNotification } = useContext(TriggerNotificationContext);

  const [showPassword, setShowPassword] = useState(false);

  // --- TEMA ---
  const [theme, setTheme] = useState(() => localStorage.getItem("theme") || "dark");
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  // --- DATI ---
  const [user, setUser] = useState(null);
  const [statGen, setStatGen] = useState(null);
  const [statUtente, setStatUtente] = useState(null);

  useEffect(() => {
    getUserInfo().then(u => setUser(u));

    fetch("/api/home/stats")
      .then(r => r.json())
      .then(data => setStatGen(data))
      .catch(err => console.error(err));

    fetch("/api/utenti/stat_utente")
      .then(r => r.json())
      .then(data => setStatUtente(data))
      .catch(err => console.error(err));
  }, []);

  // --- FORM modifica profilo ---
  const [editMode, setEditMode] = useState(false);
  const [formData, setFormData] = useState({ nome: "", cognome: "", email: "" });

  useEffect(() => {
    if (user) setFormData({ nome: user.nome ?? "", cognome: user.cognome ?? "" });
  }, [user]);

  const [savingProfile, setSavingProfile] = useState(false);

  function handleSaveProfile() {
    setSavingProfile(true);
    fetch("/api/utenti/profilo", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(formData),
    })
      .then(r => r.json())
      .then(() => {
        triggerNotification("Profilo aggiornato", "Le tue informazioni sono state salvate.", "success");
        setEditMode(false);
      })
      .catch(() => triggerNotification("Errore", "Errore durante il salvataggio. Riprova.", "error"))
      .finally(() => setSavingProfile(false));
  }

  // --- CAMBIO PASSWORD ---
  const [pwForm, setPwForm] = useState({ attuale: "", nuova: "", conferma: "" });
  const [pwError, setPwError] = useState("");

  function handleChangePw() {
    if (pwForm.nuova !== pwForm.conferma) {
      setPwError("Le password non coincidono.");
      return;
    }
    if (pwForm.nuova.length < 8) {
      setPwError("La nuova password deve contenere almeno 8 caratteri.");
      return;
    }
    setPwError("");
    fetch("/api/utenti/password", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password_attuale: pwForm.attuale, password_nuova: pwForm.nuova }),
    })
      .then(r => {
        if (!r.ok) throw new Error();
        triggerNotification("Password aggiornata", "La tua password è stata cambiata con successo.", "success");
        setPwForm({ attuale: "", nuova: "", conferma: "" });
      })
      .catch(() => setPwError("Password attuale errata o errore di rete."));
  }








  // --- ELIMINA ACCOUNT ---
const [deletePassword, setDeletePassword] = useState("");
const [deleteError, setDeleteError] = useState("");
const [deletingAccount, setDeletingAccount] = useState(false);

async function handleDeleteAccount() {
  setDeleteError("");
  setDeletingAccount(true);
  try {
    const r = await fetch("/api/utenti/account", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: deletePassword }),
    });
    if (!r.ok) {
      const data = await r.json();
      setDeleteError(data.error ?? "Errore durante l'eliminazione.");
      return;
    }
    // Sessione già distrutta lato server: redirect al login
    window.location.href = "/login_page/";
  } catch {
    setDeleteError("Errore di rete. Riprova.");
  } finally {
    setDeletingAccount(false);
  }
}











  // --- MODALE STORICO PUNTI ---
  function openStoricoTable() {
    openModal({
      title: "Storico punteggi personale",
      content: (
        <div style={{ overflowX: "auto" }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Evento</th>
                <th>Punti</th>
                <th>Data</th>
              </tr>
            </thead>
            <tbody>
              {statUtente.punti.storico.map((item, i) => (
                <tr key={i}>
                  <td>{item.denominazione_evento}</td>
                  <td style={{
                    color: item.tipo === "AGGIUNTA" ? "var(--accent-success)" : "var(--accent-danger)",
                    fontWeight: 900,
                  }}>
                    {item.tipo === "AGGIUNTA" ? "+" : "−"}{item.punti}
                  </td>
                  <td>{formattaData_OnlyData(item.data_ora_operazione)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ),
      confirmText: "Chiudi",
      cancelText: null,
      style: "primary",
      max_width: "90%",
    });
  }

  // --- LOADER ---
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (statGen && user && statUtente) setLoading(false);
  }, [statGen, user, statUtente]);

  if (loading) return <Loader />;

  // Ultime 3 voci dello storico punti per il riepilogo rapido
  const storicoRecente = (statUtente?.punti?.storico ?? []).slice(0, 3);


  return (
    <>
      {/* --- SIDEBAR --- */}
      <aside className="sidebar">
        <img className="sidebar-brand" />
        <ul className="sidebar-menu">
          <li className="menu-item">
            <a href="../home/">
              <span className="material-symbols-outlined">home</span>
              <span>Corsi</span>
            </a>
          </li>
          <li className="menu-item">
            <a href="../home/classification/">
              <span className="material-symbols-outlined">trophy</span>
              <span>Classifica generale</span>
            </a>
          </li>
          {user.ruolo === "SUPERUSER" && (
            <li className="menu-item">
              <a href="/admin/">
                <span className="material-symbols-outlined">admin_panel_settings</span>
                <span>Amministrazione</span>
              </a>
            </li>
          )}
        </ul>
      </aside>

      {/* --- CORPO --- */}
      <main className="main-content">

        <header className="navbar">
          <div className="nav-left">
            <span style={{ fontWeight: 700, fontSize: "1.1rem", color: "var(--text-secondary)" }}>
              Gestione account
            </span>
          </div>
          <div className="nav-right">
            <button className="theme-toggle-btn" onClick={() => setTheme(t => t === "dark" ? "light" : "dark")} title="Cambia tema">
              <span className="material-symbols-outlined">
                {theme === "dark" ? "light_mode" : "dark_mode"}
              </span>
            </button>
            <UserProfile />
          </div>
        </header>

        <div className="dashboard-body">

          {/* ── 1. INTESTAZIONE PROFILO ─────────────────────────────── */}
          <div style={{
            background: "linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%)",
            borderRadius: "var(--radius-lg)",
            padding: "clamp(1.5rem, 4vw, 2rem)",
            color: "#fff",
            display: "flex",
            alignItems: "center",
            gap: "1.5rem",
            flexWrap: "wrap",
            boxShadow: "var(--shadow-lg)",
          }}>
            {/* Avatar iniziali */}
            <div style={{
              width: 72, height: 72, borderRadius: "50%",
              background: "rgba(255,255,255,0.18)",
              border: "2px solid rgba(255,255,255,0.3)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: "1.8rem", fontWeight: 800, flexShrink: 0,
            }}>
              {(user.nome?.[0] ?? "") + (user.cognome?.[0] ?? "")}
            </div>

            <div style={{ flexGrow: 1, minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 6 }}>
                <h1 style={{ fontSize: "clamp(1.3rem, 3vw, 1.7rem)", fontWeight: 800, letterSpacing: "-.5px" }}>
                  {user.nome} {user.cognome}
                </h1>
                <RuoloBadge ruolo={user.ruolo} />
              </div>
              <p style={{ opacity: .85, fontSize: ".95rem" }}>{user.email}</p>
            </div>

            {/* Punteggio totale in evidenza */}
            <div style={{
              background: "rgba(255,255,255,0.12)", backdropFilter: "blur(8px)",
              border: "1px solid rgba(255,255,255,0.15)",
              borderRadius: "var(--radius-md)",
              padding: "14px 24px", textAlign: "center", flexShrink: 0,
            }}>
              <span style={{ fontSize: "clamp(1.4rem, 3vw, 1.8rem)", fontWeight: 800, display: "block" }}>
                {statUtente?.punti?.saldo ?? 0}
              </span>
              <span style={{ fontSize: ".7rem", textTransform: "uppercase", letterSpacing: ".5px", opacity: .8 }}>
                Punti totali
              </span>
            </div>
          </div>


          {/* ── 2. CARD STATISTICHE ─────────────────────────────────── */}
          <div>
            <div className="section-header">
              <h2 className="section-title">La tua attività</h2>
            </div>
            <div className="admin-grid">

              <div className="admin-stat-card">
                <div className="admin-stat-label">Esercitazioni</div>
                <div className="admin-stat-value">{statUtente?.numero_esercitazioni ?? 0}</div>
                <div className="admin-stat-desc">
                  {(statUtente?.numero_esercitazioni)
                    ? `Ultima il ${formattaData_OnlyData(statUtente.data_ora_ultima_esercitazione)}`
                    : "Nessuna esercitazione ancora"}
                </div>
              </div>

              <div className="admin-stat-card">
                <div className="admin-stat-label">Simulazioni</div>
                <div className="admin-stat-value">{statUtente?.numero_simulazioni ?? 0}</div>
                <div className="admin-stat-desc">
                  {(statUtente?.numero_simulazioni)
                    ? `Ultima il ${formattaData_OnlyData(statUtente.data_ora_ultima_simulazione)}`
                    : "Nessuna simulazione ancora"}
                </div>
              </div>

              <div className="admin-stat-card">
                <div className="admin-stat-label">Posizione in classifica</div>
                <div className="admin-stat-value">
                  {statUtente?.posizione_classifica
                    ? `#${statUtente.posizione_classifica}`
                    : "—"}
                </div>
                <div className="admin-stat-desc">
                  su {statGen?.length ?? "?"} studenti iscritti
                </div>
              </div>

            </div>
          </div>


          {/* ── 3. STORICO PUNTI (preview + bottone) ────────────────── */}
          <div>
            <div className="section-header">
              <h2 className="section-title">Ultime variazioni punti</h2>
              <button className="btn btn-secondary" onClick={openStoricoTable}>
                Vedi tutto
              </button>
            </div>

            {storicoRecente.length === 0 ? (
              <div style={{
                textAlign: "center", padding: "2.5rem 1rem",
                color: "var(--text-muted)", background: "var(--bg-secondary)",
                borderRadius: "var(--radius-md)", border: "1px solid var(--border-color)",
              }}>
                <span className="material-symbols-outlined" style={{ fontSize: 40, marginBottom: 8, display: "block" }}>
                  history
                </span>
                Nessuna variazione punti ancora registrata.
              </div>
            ) : (
              <div className="admin-recent-list">
                {storicoRecente.map((item, i) => (
                  <div className="admin-recent-item" key={i}>
                    <div>
                      <div className="admin-recent-title">{item.denominazione_evento}</div>
                      <div className="admin-recent-subtitle">{formattaDataOra(item.data_ora_operazione)}</div>
                    </div>
                    <span style={{
                      fontWeight: 900, fontSize: "1rem",
                      color: item.tipo === "AGGIUNTA" ? "var(--accent-success)" : "var(--accent-danger)",
                    }}>
                      {item.tipo === "AGGIUNTA" ? "+" : "−"}{item.punti} pt
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>


          {/* ── 4. MODIFICA PROFILO ──────────────────────────────────── */}
          <div>
            <div className="section-header">
              <h2 className="section-title">Informazioni personali</h2>
              {!editMode && !user.isGoogleAccount && (
                <button className="btn btn-secondary" onClick={() => setEditMode(true)}>
                  <span className="material-symbols-outlined" style={{ fontSize: 18, verticalAlign: "middle", marginRight: 6 }}>
                    edit
                  </span>
                  Modifica
                </button>
              )}
            </div>

            <div className="practice-creator-box">
              {user.isGoogleAccount && (
                <div style={{
                  background: "var(--bg-secondary)",
                  border: "1px solid var(--border-color)",
                  borderRadius: "var(--radius-sm)",
                  padding: "10px 14px",
                  color: "var(--text-muted)",
                  fontSize: ".85rem",
                  marginBottom: 20,
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 18 }}>info</span>
                  Nome e cognome sono gestiti dal tuo account Google e non possono essere modificati qui.
                </div>
              )}
              {editMode && !user.isGoogleAccount ? (
                /* -- form di modifica -- */
                <>
                  <div className="form-row" style={{ marginBottom: 20 }}>
                    <div className="form-group">
                      <label className="form-label">Nome</label>
                      <input
                        className="form-input"
                        value={formData.nome}
                        onChange={e => setFormData(p => ({ ...p, nome: e.target.value }))}
                  required={true}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Cognome</label>
                      <input
                        className="form-input"
                        value={formData.cognome}
                        onChange={e => setFormData(p => ({ ...p, cognome: e.target.value }))}
                  required={true}
                      />
                    </div>
                  </div>

       {/*           <div className="form-group" style={{ marginBottom: 24 }}>
                    <label className="form-label">Email</label>
                    <input
                      className="form-input"
                      type="email"
                      value={formData.email}
                      onChange={e => setFormData(p => ({ ...p, email: e.target.value }))}
                  required={true}
                    />
                  </div>         */}

                  <div className="practice-actions">
                    <button className="btn btn-ghost" onClick={() => setEditMode(false)} disabled={savingProfile}>
                      Annulla
                    </button>
                    <button className="btn btn-primary" onClick={handleSaveProfile} disabled={savingProfile}>
                      {savingProfile ? "Salvataggio…" : "Salva modifiche"}
                    </button>
                  </div>
                </>
              ) : (
                /* -- visualizzazione read-only -- */
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "20px 32px" }}>
                  {[
                    { label: "Nome", value: user.nome },
                    { label: "Cognome", value: user.cognome },
                    { label: "Email", value: user.email },
                    { label: "Ruolo", value: <RuoloBadge ruolo={user.ruolo} /> },
                  ].map(({ label, value }) => (
                    <div key={label}>
                      <div style={{ fontSize: ".75rem", textTransform: "uppercase", letterSpacing: ".5px", fontWeight: 700, color: "var(--text-muted)", marginBottom: 4 }}>
                        {label}
                      </div>
                      <div style={{ fontWeight: 600, color: "var(--text-primary)" }}>{value ?? "—"}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>


          {/* ── 5. CAMBIO PASSWORD ───────────────────────────────────── */}
          <div>
            <div className="section-header">
              <h2 className="section-title">Sicurezza</h2>
            </div>

            <div className="practice-creator-box">
              {user.isGoogleAccount ? (
                <div style={{
                  background: "var(--bg-secondary)",
                  border: "1px solid var(--border-color)",
                  borderRadius: "var(--radius-sm)",
                  padding: "10px 14px",
                  color: "var(--text-muted)",
                  fontSize: ".85rem",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 18 }}>info</span>
                  Hai eseguito l'accesso con Google: questo account non ha una password da modificare qui.
                </div>
              ) : (
              <>
              <p className="practice-subtitle" style={{ marginBottom: 20 }}>
                Scegli una password di almeno 8 caratteri. Non condividerla con nessuno.
              </p>

              <div className="form-group" style={{ marginBottom: 16 }}>
                <label className="form-label">Password attuale</label>
                <div className="password-input-wrapper">
                <input
                  className="form-input"
                  type={showPassword ? "text" : "password"} // Switch dinamico
                  placeholder="••••••••"
                  value={pwForm.attuale}
                  onChange={e => setPwForm(p => ({ ...p, attuale: e.target.value }))}
                  style={{ paddingRight: '45px' }} // Evita la sovrapposizione del testo all'icona
                  required={true}
                />
                <button 
      type="button" // Evita il submit automatico del form al click
      className="password-toggle-btn"
      onClick={() => setShowPassword(!showPassword)}
      aria-label={showPassword ? "Nascondi password" : "Mostra password"}
    >
      <span className="material-symbols-outlined">
        {showPassword ? 'visibility_off' : 'visibility'}
      </span>
    </button>
  </div>
              </div>

              <div className="form-row" style={{ marginBottom: 16 }}>
                <div className="form-group">
                  <label className="form-label">Nuova password</label>
                  <input
                    className="form-input"
                    type="password"
                    placeholder="••••••••"
                    value={pwForm.nuova}
                    onChange={e => setPwForm(p => ({ ...p, nuova: e.target.value }))}
                  required={true}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Conferma nuova password</label>
                  <input
                    className="form-input"
                    type="password"
                    placeholder="••••••••"
                    value={pwForm.conferma}
                    onChange={e => setPwForm(p => ({ ...p, conferma: e.target.value }))}
                  required={true}
                  />
                </div>
              </div>

              {pwError && (
                <div style={{
                  background: "color-mix(in srgb, var(--accent-danger) 9%, transparent)",
                  border: "1px solid color-mix(in srgb, var(--accent-danger) 27%, transparent)",
                  borderLeft: "4px solid var(--accent-danger)",
                  borderRadius: "var(--radius-sm)",
                  padding: "10px 14px",
                  color: "var(--accent-danger)",
                  fontSize: ".9rem",
                  marginBottom: 16,
                }}>
                  {pwError}
                </div>
              )}

              <div className="practice-actions">
                <button
                  className="btn btn-primary"
                  onClick={handleChangePw}
                  disabled={!pwForm.attuale || !pwForm.nuova || !pwForm.conferma}
                >
                  Aggiorna password
                </button>
              </div>
              </>
              )}
            </div>
          </div>








          {/* ── 6. ELIMINA ACCOUNT ──────────────────────────────────── */}
<div>
  <div className="section-header">
    <h2 className="section-title">Zona pericolosa</h2>
  </div>

  <div className="practice-creator-box" style={{ borderColor: "color-mix(in srgb, var(--accent-danger) 27%, transparent)" }}>
    <p className="practice-subtitle" style={{ marginBottom: 20 }}>
      L'eliminazione dell'account è <strong>irreversibile</strong>: tutti i tuoi dati,
      esercitazioni e punti verranno cancellati definitivamente.
    </p>

    {!user.isGoogleAccount && (
      <div className="form-group" style={{ marginBottom: 16 }}>
        <label className="form-label">Conferma con la tua password</label>
        <input
          className="form-input"
          type="password"
          placeholder="••••••••"
          value={deletePassword}
          onChange={e => setDeletePassword(e.target.value)}
          required={true}
        />
      </div>
    )}

    {deleteError && (
      <div style={{
        background: "color-mix(in srgb, var(--accent-danger) 9%, transparent)",
        border: "1px solid color-mix(in srgb, var(--accent-danger) 27%, transparent)",
        borderLeft: "4px solid var(--accent-danger)",
        borderRadius: "var(--radius-sm)",
        padding: "10px 14px",
        color: "var(--accent-danger)",
        fontSize: ".9rem",
        marginBottom: 16,
      }}>
        {deleteError}
      </div>
    )}

    <div className="practice-actions">
      <button
        className="btn"
        style={{
          backgroundColor: "var(--accent-danger)",
          color: "#fff",
          opacity: (!user.isGoogleAccount && !deletePassword) ? 0.5 : 1,
          cursor: (!user.isGoogleAccount && !deletePassword) ? "not-allowed" : "pointer",
        }}
        disabled={(!user.isGoogleAccount && !deletePassword) || deletingAccount}
        onClick={handleDeleteAccount}
      >
        {deletingAccount ? "Eliminazione in corso…" : "Elimina il mio account"}
      </button>
    </div>
  </div>
</div>















        </div>{/* fine dashboard-body */}
      </main>
    </>
  );
}

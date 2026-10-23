import React, { useState, useEffect, useContext } from "react";
import ModalContext from "../global_components/modal/ModalContext";
import TriggerNotificationContext from "../global_components/triggerNotification/TriggerNotificationContext";
import UserProfile, { getUserInfo } from "../global_components/userProfile/UserProfile";
import Loader from "../global_components/loader/Loader";

// ─── fetch override ───────────────────────────────────────────────────────────
const originalFetch = window.fetch;
window.fetch = async (...args) => {
  const response = await originalFetch(...args);
  if (response.status === 401) window.location.href = "/login_page/";
  return response;
};

// ─── helpers ──────────────────────────────────────────────────────────────────
function formattaDataOra(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("it-IT", {
    day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

// ─── Sidebar admin (condivisa) ────────────────────────────────────────────────
function AdminSidebar({ active }) {
  const voci = [
    { href: "/admin/",        icon: "dashboard",  label: "Console Admin"   },
    { href: "/admin/utenti/", icon: "group",      label: "Gestione Utenti" },
    { href: "/admin/corsi/",  icon: "school",     label: "Gestione Corsi"  },
    { href: "/home/",         icon: "arrow_back", label: "Torna alla home"       },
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

// ─── Card accesso rapido ──────────────────────────────────────────────────────
function QuickCard({ icon, title, desc, href, count, countLabel }) {
  return (
    <a href={href} style={{ textDecoration: "none" }}>
      <div className="course-card" style={{ minHeight: 180, cursor: "pointer" }}>
        <div>
          <div className="course-header">
            <div className="course-icon-wrapper">
              <span className="material-symbols-outlined" style={{ fontSize: 22 }}>{icon}</span>
            </div>
          </div>
          <h3 className="course-title">{title}</h3>
          <p className="course-description">{desc}</p>
        </div>
        {count !== undefined && (
          <div className="course-footer">
            <span style={{ fontSize: ".85rem", fontWeight: 700, color: "var(--primary)" }}>
              {count} {countLabel}
            </span>
            <span className="btn-course">
              Apri →
            </span>
          </div>
        )}
      </div>
    </a>
  );
}


// ─────────────────────────────────────────────────────────────────────────────
// COMPONENTE PRINCIPALE
// ─────────────────────────────────────────────────────────────────────────────
export default function App() {
  const { triggerNotification } = useContext(TriggerNotificationContext);

  const [theme, setTheme] = useState(() => localStorage.getItem("theme") || "dark");
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  const [user,    setUser]    = useState(null);
  const [stats,   setStats]   = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getUserInfo().then(u => setUser(u));
    fetch("/api/admin/stats")
      .then(r => r.json())
      .then(setStats)
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader />;

  const statCards = [
    { label: "Utenti",        value: stats?.totale_utenti,       icon: "group"         },
    { label: "Corsi",         value: stats?.totale_corsi,        icon: "school"        },
    { label: "Esercizi",      value: stats?.totale_esercizi,     icon: "quiz"          },
    { label: "Esercitazioni", value: stats?.totale_esercitazioni,icon: "fitness_center" },
    { label: "Simulazioni",   value: stats?.totale_simulazioni,  icon: "assignment"    },
    { label: "Punti distrib.",value: stats?.punti_distribuiti,   icon: "stars"         },
    { label: "Immagini",      value: stats?.totale_immagini,     icon: "image"         },
    { label: "Immagini inutilizzate", value: stats?.immagini_inutilizzate, icon: "hide_image" },
  ];

  return (
    <>
      <AdminSidebar active="../admin/" />

      <main className="main-content">
        <header className="navbar">
          <div className="nav-left">
            <span style={{ fontWeight: 700, fontSize: "1.05rem", color: "var(--text-secondary)" }}>
              Console Amministrazione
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

          {/* ── Banner benvenuto ── */}
          <div style={{
            background: "linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%)",
            borderRadius: "var(--radius-lg)", padding: "clamp(1.5rem,4vw,2rem)",
            color: "#fff", display: "flex", justifyContent: "space-between",
            alignItems: "center", gap: "1.5rem", flexWrap: "wrap",
            boxShadow: "var(--shadow-lg)",
          }}>
            <div>
              <h1 style={{ fontSize: "clamp(1.3rem,3vw,1.7rem)", fontWeight: 800, letterSpacing: "-.5px", marginBottom: 6 }}>
                Benvenuto, {user?.nome}
              </h1>
              <p style={{ opacity: .85, fontSize: ".92rem" }}>
                Console di amministrazione — accesso completo alla piattaforma
              </p>
            </div>
            <div style={{
              background: "rgba(255,255,255,.12)", backdropFilter: "blur(8px)",
              border: "1px solid rgba(255,255,255,.15)", borderRadius: "var(--radius-md)",
              padding: "10px 20px", display: "flex", alignItems: "center", gap: 8,
            }}>
              <span className="material-symbols-outlined" style={{ fontSize: 20 }}>admin_panel_settings</span>
              <span style={{ fontWeight: 700, fontSize: ".9rem" }}>SUPERUSER</span>
            </div>
          </div>

          {/* ── Stats grid ── */}
          <div>
            <div className="section-header"><h2 className="section-title">Panoramica piattaforma</h2></div>
            <div className="admin-grid">
              {statCards.map(({ label, value, icon }) => (
                <div className="admin-stat-card" key={label}>
                  <div className="admin-stat-label" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span className="material-symbols-outlined" style={{ fontSize: 15 }}>{icon}</span>
                    {label}
                  </div>
                  <div className="admin-stat-value">{value ?? "—"}</div>
                </div>
              ))}
            </div>
          </div>

          {/* ── Accesso rapido ── */}
          <div>
            <div className="section-header"><h2 className="section-title">Sezioni</h2></div>
            <div className="grid-courses" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(260px,1fr))" }}>
              <QuickCard
                href="utenti/" icon="group"
                title="Gestione Utenti"
                desc="Visualizza tutti gli utenti, gestisci i loro punti e consulta lo storico."
                count={stats?.totale_utenti} countLabel="utenti registrati"
              />
              <QuickCard
                href="corsi/" icon="school"
                title="Gestione Corsi"
                desc="Crea, modifica ed elimina corsi. Assegna manager e permessi agli utenti."
                count={stats?.totale_corsi} countLabel="corsi attivi"
              />
            </div>
          </div>

          {/* ── Attività recente punti ── */}
          <div>
            <div className="section-header">
              <h2 className="section-title">Attività recente — Punti</h2>
            </div>
            <div className="admin-table-card">
              {(!stats?.attivita_recente?.length) ? (
                <div style={{ textAlign: "center", padding: "2rem", color: "var(--text-muted)" }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 36, display: "block", marginBottom: 8 }}>history</span>
                  Nessuna attività ancora.
                </div>
              ) : (
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Utente</th>
                      <th>Evento</th>
                      <th>Corso</th>
                      <th>Punti</th>
                      <th>Data</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.attivita_recente.map(a => (
                      <tr key={a.id}>
                        <td style={{ fontWeight: 600 }}>{a.nome} {a.cognome}</td>
                        <td>{a.denominazione_evento}</td>
                        <td style={{ color: "var(--text-muted)", fontSize: ".85rem" }}>{a.nome_materia || "—"}</td>
                        <td>
                          <span style={{
                            fontWeight: 800,
                            color: a.tipo === "AGGIUNTA" ? "var(--accent-success)" : "var(--accent-danger)",
                          }}>
                            {a.tipo === "AGGIUNTA" ? "+" : "−"}{a.punti}
                          </span>
                        </td>
                        <td style={{ color: "var(--text-muted)", fontSize: ".82rem", whiteSpace: "nowrap" }}>
                          {formattaDataOra(a.data_ora_operazione)}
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

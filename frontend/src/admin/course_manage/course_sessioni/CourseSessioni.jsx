import React, { useState, useEffect, useContext } from "react";
import { Helmet } from "react-helmet-async";
import ModalContext from "../../../global_components/modal/ModalContext";
import TriggerNotificationContext from "../../../global_components/triggerNotification/TriggerNotificationContext";
import UserProfile, { getUserInfo } from "../../../global_components/userProfile/UserProfile";
import Loader from "../../../global_components/loader/Loader";
import MathText from "../components/MathText";

// ─── fetch override ───────────────────────────────────────────────────────────
const originalFetch = window.fetch;
window.fetch = async (...args) => {
  const response = await originalFetch(...args);
  if (response.status === 401) window.location.href = "/login_page/";
  return response;
};

const materiaId = new URLSearchParams(window.location.search).get("id");

// ─── costanti ──────────────────────────────────────────────────────────────────
const TIPO_META = {
  1: { label: "Codice",          icon: "code"                   },
  2: { label: "Scelta singola",  icon: "radio_button_checked"   },
  3: { label: "Scelta multipla", icon: "check_box"              },
  4: { label: "Risposta aperta", icon: "edit_note"              },
  5: { label: "Completamento",   icon: "text_fields"            },
  7: { label: "Scelta select",   icon: "arrow_drop_down_circle" },
};

// ─── helpers ───────────────────────────────────────────────────────────────────
function formattaDataOra(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("it-IT", {
    day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

function formattaData(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("it-IT", { day: "2-digit", month: "2-digit", year: "numeric" });
}

// Decodifica il campo `risposta` (JSON stringificato dal client)
function parseRisposta(risposta) {
  if (risposta === null || risposta === undefined) return null;
  try { return JSON.parse(risposta); } catch { return risposta; }
}

// Risolve un id di opzione_risposta nel testo corrispondente.
// Per i tipi a scelta (multipla/singola/select) `risposta` contiene l'id
// (o gli id) dell'opzione selezionata, non il testo: va cercato in `opzioni`.
function getOpzioneTesto(id, opzioni) {
  const found = opzioni?.find(o => String(o.id) === String(id));
  return found ? found.testo_opzione : `[opzione ${id} non trovata]`;
}

// Formatta punteggio decimal(5,4) → percentuale colorata
function PunteggioChip({ punteggio }) {
  if (punteggio === null || punteggio === undefined) return <span style={{ color: "var(--text-muted)" }}>—</span>;
  const perc = Math.round(Number(punteggio) * 100);
  const color = perc >= 80 ? "var(--accent-success)" : perc >= 50 ? "var(--accent-warning)" : "var(--accent-danger)";
  return (
    <span style={{
      background: `color-mix(in srgb, ${color} 9%, transparent)`, color, border: `1px solid color-mix(in srgb, ${color} 27%, transparent)`,
      padding: "2px 10px", borderRadius: "999px", fontSize: ".8rem", fontWeight: 800,
    }}>
      {perc}%
    </span>
  );
}

function TypeBadge({ tipo }) {
  const meta = TIPO_META[tipo] || { label: tipo, icon: "quiz" };
  return (
    <span style={{
      background: "var(--primary-light)", color: "var(--primary)",
      padding: "2px 8px", borderRadius: "999px", fontSize: ".72rem", fontWeight: 700,
      display: "inline-flex", alignItems: "center", gap: 3, whiteSpace: "nowrap",
    }}>
      <span className="material-symbols-outlined" style={{ fontSize: 12 }}>{meta.icon}</span>
      {meta.label}
    </span>
  );
}

function StatoBadge({ consegnata }) {
  return consegnata ? (
    <span style={{
      background: "color-mix(in srgb, var(--accent-success) 9%, transparent)", color: "var(--accent-success)",
      border: "1px solid color-mix(in srgb, var(--accent-success) 27%, transparent)",
      padding: "2px 10px", borderRadius: "999px", fontSize: ".72rem", fontWeight: 700,
    }}>
      Consegnata
    </span>
  ) : (
    <span style={{
      background: "color-mix(in srgb, var(--accent-warning) 9%, transparent)", color: "var(--accent-warning)",
      border: "1px solid color-mix(in srgb, var(--accent-warning) 27%, transparent)",
      padding: "2px 10px", borderRadius: "999px", fontSize: ".72rem", fontWeight: 700,
    }}>
      In corso
    </span>
  );
}

function SessioneTipoBadge({ tipo }) {
  const isEsame = tipo === "ESAME";
  return (
    <span style={{
      background: isEsame ? "var(--secondary)18" : "var(--primary-light)",
      color: isEsame ? "var(--secondary)" : "var(--primary)",
      border: `1px solid ${isEsame ? "var(--secondary)44" : "var(--primary)44"}`,
      padding: "2px 10px", borderRadius: "999px", fontSize: ".72rem", fontWeight: 700,
    }}>
      {isEsame ? "Simulazione" : "Esercitazione"}
    </span>
  );
}


// ─────────────────────────────────────────────────────────────────────────────
// COMPONENTE DETTAGLIO SESSIONE (contenuto del modal con tab)
// ─────────────────────────────────────────────────────────────────────────────
function SessioneDetailContent({ sessioneId }) {
  const [dettaglio,  setDettaglio]  = useState(null);
  const [loading,    setLoading]    = useState(true);
  const [activeTab,  setActiveTab]  = useState(0);
  const [errore,     setErrore]     = useState("");

  useEffect(() => {
    fetch(`/api/manager/sessioni/${sessioneId}`)
      .then(r => r.json())
      .then(data => {
        if (data.error) { setErrore(data.error); return; }
        setDettaglio(data);
      })
      .catch(() => setErrore("Errore nel caricamento della sessione."))
      .finally(() => setLoading(false));
  }, [sessioneId]);

  if (loading) return (
    <div style={{ textAlign: "center", padding: "2rem", color: "var(--text-muted)" }}>
      <span className="material-symbols-outlined" style={{ fontSize: 36, display: "block", marginBottom: 8 }}>hourglass_empty</span>
      Caricamento sessione...
    </div>
  );

  if (errore) return (
    <div style={{
      background: "color-mix(in srgb, var(--accent-danger) 9%, transparent)", border: "1px solid color-mix(in srgb, var(--accent-danger) 27%, transparent)",
      borderLeft: "4px solid var(--accent-danger)", borderRadius: "var(--radius-sm)",
      padding: "10px 14px", color: "var(--accent-danger)",
    }}>{errore}</div>
  );

  const esercizi  = dettaglio.esercizi ?? [];
  const esercizio = esercizi[activeTab];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

      {/* Header sessione */}
      <div style={{
        background: "var(--bg-primary)", border: "1px solid var(--border-color)",
        borderRadius: "var(--radius-md)", padding: "12px 16px",
        display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap",
      }}>
        <div style={{
          width: 40, height: 40, borderRadius: "50%",
          background: "var(--primary-light)", color: "var(--primary)",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontWeight: 800, fontSize: "1rem", flexShrink: 0,
        }}>
          {(dettaglio.nome?.[0] ?? "") + (dettaglio.cognome?.[0] ?? "")}
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 700 }}>{dettaglio.nome} {dettaglio.cognome}</div>
          <div style={{ fontSize: ".78rem", color: "var(--text-muted)" }}>{dettaglio.email}</div>
        </div>
        <div style={{ marginLeft: "auto", display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <SessioneTipoBadge tipo={dettaglio.tipo} />
          <StatoBadge consegnata={dettaglio.consegnata} />
          <span style={{ fontSize: ".78rem", color: "var(--text-muted)" }}>
            {formattaDataOra(dettaglio.data_ora_inizio)}
            {dettaglio.data_ora_fine && <> → {formattaDataOra(dettaglio.data_ora_fine)}</>}
          </span>
        </div>
      </div>

      {esercizi.length === 0 ? (
        <div style={{ textAlign: "center", padding: "1.5rem", color: "var(--text-muted)" }}>
          Nessun esercizio in questa sessione.
        </div>
      ) : (
        <>
          {/* Tab bar esercizi */}
          <div style={{
            display: "flex", overflowX: "auto", gap: 4,
            borderBottom: "1px solid var(--border-color)",
            paddingBottom: 0, scrollbarWidth: "thin",
          }}>
            {esercizi.map((e, i) => (
              <button
                key={e.id}
                onClick={() => setActiveTab(i)}
                style={{
                  padding: "8px 14px",
                  borderRadius: "var(--radius-sm) var(--radius-sm) 0 0",
                  border: "1px solid var(--border-color)",
                  borderBottom: activeTab === i ? "1px solid var(--bg-secondary)" : "1px solid var(--border-color)",
                  background: activeTab === i ? "var(--bg-secondary)" : "var(--bg-primary)",
                  color: activeTab === i ? "var(--primary)" : "var(--text-muted)",
                  fontWeight: activeTab === i ? 700 : 500,
                  fontSize: ".82rem",
                  whiteSpace: "nowrap",
                  cursor: "pointer",
                  display: "flex", alignItems: "center", gap: 5,
                  marginBottom: -1,
                  flexShrink: 0,
                  transition: "background .1s",
                }}
              >
                <span style={{
                  width: 18, height: 18, borderRadius: "50%",
                  background: e.risposta !== null && e.risposta !== undefined
                    ? (e.punteggio !== null ? (Number(e.punteggio) > 0 ? "var(--accent-success)" : "var(--accent-danger)") : "var(--accent-warning)")
                    : "var(--border-color)",
                  display: "inline-flex", alignItems: "center", justifyContent: "center",
                  fontSize: ".65rem", color: "#fff", fontWeight: 800, flexShrink: 0,
                }}>
                  {i + 1}
                </span>
                Es. {i + 1}
              </button>
            ))}
          </div>

          {/* Contenuto tab attivo */}
          {esercizio && (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>

              {/* Intestazione esercizio */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <TypeBadge tipo={esercizio.id_tipo_domanda} />
                  {esercizio.lang && (
                    <span style={{ fontSize: ".75rem", color: "var(--text-muted)", display: "flex", alignItems: "center", gap: 3 }}>
                      <span className="material-symbols-outlined" style={{ fontSize: 13 }}>terminal</span>
                      {esercizio.lang}
                    </span>
                  )}
                </div>
                {esercizio.consegnata !== 0 && <PunteggioChip punteggio={esercizio.punteggio} />}
              </div>

              {/* Testo esercizio */}
              <div>
                <div style={{ fontSize: ".72rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".5px", color: "var(--text-muted)", marginBottom: 6 }}>
                  Testo
                </div>
                <div style={{
                  background: "var(--bg-primary)", border: "1px solid var(--border-color)",
                  borderRadius: "var(--radius-sm)", padding: "12px 14px",
                  lineHeight: 1.7, fontSize: ".93rem",
                }}>
                  <MathText html={esercizio.testo || "<em>Nessun testo.</em>"} />
                </div>
              </div>

              {/* Opzioni (per tipi a scelta) */}
              {esercizio.opzioni?.length > 0 && (
                <div>
                  <div style={{ fontSize: ".72rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".5px", color: "var(--text-muted)", marginBottom: 6 }}>
                    Opzioni
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {esercizio.opzioni.map((op, oi) => (
                      <div key={oi} style={{
                        display: "flex", alignItems: "center", gap: 8,
                        padding: "7px 12px",
                        borderRadius: "var(--radius-sm)",
                        border: "1px solid var(--border-color)",
                        background: op.corretta
                          ? "color-mix(in srgb, var(--accent-success) 7%, transparent)"
                          : "var(--bg-primary)",
                        borderColor: op.corretta ? "color-mix(in srgb, var(--accent-success) 27%, transparent)" : "var(--border-color)",
                        fontSize: ".88rem",
                      }}>
                        <span className="material-symbols-outlined" style={{
                          fontSize: 16,
                          color: op.corretta ? "var(--accent-success)" : "var(--text-muted)",
                          flexShrink: 0,
                        }}>
                          {op.corretta ? "check_circle" : "radio_button_unchecked"}
                        </span>
                        <MathText html={op.testo_opzione} />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Risposta utente */}
              <div>
                <div style={{ fontSize: ".72rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".5px", color: "var(--text-muted)", marginBottom: 6 }}>
                  Risposta dell'utente
                </div>

                {(() => {
                  const raw      = parseRisposta(esercizio.risposta);
                  const isCodice = esercizio.id_tipo_domanda === 1;
                  const isEmpty  = raw === null || raw === undefined || raw === "" || (Array.isArray(raw) && raw.length === 0);

                  if (isEmpty) return (
                    <div style={{ color: "var(--text-muted)", fontStyle: "italic", fontSize: ".88rem" }}>
                      {dettaglio.consegnata ? "Nessuna risposta fornita." : "Sessione non ancora consegnata."}
                    </div>
                  );

                  if (isCodice) return (
                    <pre style={{
                      background: "var(--bg-primary)", border: "1px solid var(--border-color)",
                      borderRadius: "var(--radius-sm)", padding: "12px 14px",
                      fontFamily: "monospace", fontSize: ".82rem",
                      overflowX: "auto", whiteSpace: "pre-wrap", wordBreak: "break-all",
                      lineHeight: 1.6, maxHeight: 240, overflowY: "auto",
                    }}>
                      {typeof raw === "string" ? raw : JSON.stringify(raw, null, 2)}
                    </pre>
                  );

                  const haOpzioni = esercizio.opzioni?.length > 0;

                  if (Array.isArray(raw)) return (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                      {raw.map((v, i) => (
                        <span key={i} style={{
                          background: "var(--primary-light)", color: "var(--primary)",
                          border: "1px solid var(--primary)44",
                          padding: "3px 10px", borderRadius: "999px", fontSize: ".82rem", fontWeight: 600,
                        }}>
                          <MathText html={haOpzioni ? getOpzioneTesto(v, esercizio.opzioni) : v} />
                        </span>
                      ))}
                    </div>
                  );

                  return (
                    <div style={{
                      background: "var(--bg-primary)", border: "1px solid var(--border-color)",
                      borderRadius: "var(--radius-sm)", padding: "10px 14px",
                      fontSize: ".9rem", lineHeight: 1.6,
                    }}>
                      <MathText html={haOpzioni ? getOpzioneTesto(raw, esercizio.opzioni) : String(raw)} />
                    </div>
                  );
                })()}
              </div>

              {/* Sotto-domande (esercizio composito) */}
              {esercizio.figli?.length > 0 && (
                <div>
                  <div style={{ fontSize: ".72rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".5px", color: "var(--text-muted)", marginBottom: 6 }}>
                    Sotto-domande
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {esercizio.figli.map((f, fi) => {
                      const rawF = parseRisposta(f.risposta);
                      const haOpzioniF = f.opzioni?.length > 0;
                      return (
                        <div key={f.id} style={{ border: "1px solid var(--border-color)", borderRadius: "var(--radius-sm)", padding: "10px 14px" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                            <strong style={{ fontSize: ".85rem" }}>{fi + 1}. <MathText html={f.testo} /></strong>
                            <PunteggioChip punteggio={f.punteggio} />
                          </div>

                          {haOpzioniF && (
                            <div style={{ display: "flex", flexDirection: "column", gap: 4, marginBottom: 6 }}>
                              {f.opzioni.map((op, oi) => (
                                <div key={oi} style={{
                                  display: "flex", alignItems: "center", gap: 6,
                                  fontSize: ".82rem",
                                  color: op.corretta ? "var(--accent-success)" : "var(--text-secondary)",
                                }}>
                                  <span className="material-symbols-outlined" style={{ fontSize: 14 }}>
                                    {op.corretta ? "check_circle" : "radio_button_unchecked"}
                                  </span>
                                  <MathText html={op.testo_opzione} />
                                </div>
                              ))}
                            </div>
                          )}

                          <div style={{ fontSize: ".82rem", color: "var(--text-muted)" }}>
                            Risposta:{" "}
                            {rawF === null || rawF === undefined || rawF === ""
                              ? <em>nessuna risposta</em>
                              : Array.isArray(rawF)
                                ? rawF.map(v => haOpzioniF ? getOpzioneTesto(v, f.opzioni) : v).join(", ")
                                : (haOpzioniF ? getOpzioneTesto(rawF, f.opzioni) : String(rawF))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Esito test case (solo per CODICE) */}
              {esercizio.id_tipo_domanda === 1 && esercizio.esito_test_case?.length > 0 && (
                <div>
                  <div style={{ fontSize: ".72rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".5px", color: "var(--text-muted)", marginBottom: 6 }}>
                    Test case
                    <span style={{ marginLeft: 8, fontWeight: 500, textTransform: "none", letterSpacing: 0 }}>
                      ({esercizio.esito_test_case.filter(t => t.passato).length}/{esercizio.esito_test_case.length} passati)
                    </span>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {esercizio.esito_test_case.map((tc, ti) => (
                      <div key={ti} style={{
                        display: "flex", alignItems: "flex-start", gap: 10,
                        padding: "8px 12px",
                        borderRadius: "var(--radius-sm)",
                        border: "1px solid var(--border-color)",
                        borderLeft: `3px solid ${tc.passato ? "var(--accent-success)" : "var(--accent-danger)"}`,
                        background: "var(--bg-primary)",
                        fontSize: ".83rem",
                      }}>
                        <span className="material-symbols-outlined" style={{
                          fontSize: 17, flexShrink: 0,
                          color: tc.passato ? "var(--accent-success)" : "var(--accent-danger)",
                        }}>
                          {tc.passato ? "check_circle" : "cancel"}
                        </span>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 700, marginBottom: tc.risultato ? 3 : 0 }}>
                            {tc.titolo || `Test ${ti + 1}`}
                          </div>
                          {tc.risultato && (
  <div style={{
    color: "var(--accent-danger)",
    fontFamily: "monospace",
    fontSize: ".78rem",
    whiteSpace: "pre-wrap",
    wordBreak: "break-all",
  }}>
    {typeof tc.risultato === "object"
      ? (tc.risultato.error || JSON.stringify(tc.risultato, null, 2))
      : String(tc.risultato)
    }
  </div>
)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>
          )}
        </>
      )}
    </div>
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
  const [materia,  setMateria]  = useState(null);
  const [sessioni, setSessioni] = useState([]);
  const [loading,  setLoading]  = useState(true);

  // Filtri
  const [search,      setSearch]      = useState("");
  const [tipoFilter,  setTipoFilter]  = useState(""); // "" | "ESERCITAZIONE" | "ESAME"
  const [statoFilter, setStatoFilter] = useState(""); // "" | "1" | "0"

  useEffect(() => {
    if (!materiaId) { setLoading(false); return; }
    getUserInfo().then(u => setUser(u));
    Promise.all([
      fetch(`/api/manager/materia/${materiaId}`).then(r => r.json()),
      fetch(`/api/manager/materia/${materiaId}/sessioni`).then(r => r.json()),
    ])
      .then(([mat, sess]) => { setMateria(mat); setSessioni(sess); })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  function reloadSessioni() {
    fetch(`/api/manager/materia/${materiaId}/sessioni`)
      .then(r => r.json()).then(setSessioni);
  }

  // Filtro sessioni
  const filteredSessioni = sessioni.filter(s => {
    const q = search.toLowerCase();
    const matchUser  = !search  || `${s.nome} ${s.cognome} ${s.email}`.toLowerCase().includes(q);
    const matchTipo  = !tipoFilter  || s.tipo === tipoFilter;
    const matchStato = statoFilter === "" || String(s.consegnata) === statoFilter;
    return matchUser && matchTipo && matchStato;
  });

  // Stats banner
  const totale       = sessioni.length;
  const consegnate   = sessioni.filter(s => s.consegnata).length;
  const inCorso      = totale - consegnate;
  const esercitazioni= sessioni.filter(s => s.tipo === "ESERCITAZIONE").length;
  const simulazioni  = sessioni.filter(s => s.tipo === "ESAME").length;

  // Apri dettaglio sessione
  function openSessioneDetail(s) {
    openModal({
      title: `${s.tipo === "ESAME" ? "Simulazione" : "Esercitazione"} — ${s.nome} ${s.cognome}`,
      content: <SessioneDetailContent sessioneId={s.id} />,
      confirmText: "Chiudi",
      cancelText: null,
      style: "normal",
      max_width: "68rem",
    });
  }

  // Elimina sessione
  function confirmDeleteSessione(s) {
    openModal({
      title: "Elimina sessione",
      content: (
        <>
          Eliminare la {s.tipo === "ESAME" ? "simulazione" : "esercitazione"} di{" "}
          <strong>{s.nome} {s.cognome}</strong> del {formattaData(s.data_ora_inizio)}?
          <br />
          <span style={{ color: "var(--accent-danger)", fontSize: ".9rem" }}>
            Tutte le risposte associate verranno rimosse.
          </span>
        </>
      ),
      confirmText: "Elimina",
      cancelText:  "Annulla",
      style: "warning",
      onConfirm: async () => {
        try {
          const r = await fetch(`/api/manager/sessioni/${s.id}`, { method: "DELETE" });
          const d = await r.json();
          if (!r.ok) { triggerNotification("Errore", d.error, "error"); return; }
          setSessioni(prev => prev.filter(x => x.id !== s.id));
          triggerNotification("Sessione eliminata", "Rimossa con successo.", "success");
        } catch { triggerNotification("Errore", "Errore di rete.", "error"); }
      },
    });
  }

  if (loading) return <Loader />;

  if (!materiaId) return (
    <div style={{ padding: "4rem", textAlign: "center", color: "var(--text-muted)" }}>
      Nessun corso selezionato. <a href="../home/">Torna alla dashboard.</a>
    </div>
  );

  return (
    <>
      <Helmet>
        <title>{materia?.nome_materia ? `Sessioni — ${materia.nome_materia}` : "Sessioni studenti"}</title>
      </Helmet>

      {/* Sidebar */}
      <aside className="sidebar">
        <img className="sidebar-brand" />
        <ul className="sidebar-menu">
          <li className="menu-item">
            <a href="/home/">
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

      <main className="main-content">
        <header className="navbar">
          <div className="nav-left">
            <a
              href={`../?id=${materiaId}`}
              style={{ color: "var(--text-muted)", display: "flex", alignItems: "center", gap: 4, textDecoration: "none" }}
              title="Torna a gestione corso"
            >
              <span className="material-symbols-outlined" style={{ fontSize: 20 }}>arrow_back</span>
            </a>
            <span style={{ fontWeight: 700, fontSize: "1.05rem", color: "var(--text-secondary)" }}>
              Sessioni studenti{materia?.nome_materia ? ` — ${materia.nome_materia}` : ""}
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
                Sessioni studenti
              </h1>
              <p style={{ opacity: .85, fontSize: ".92rem" }}>
                {materia?.nome_materia} — esercitazioni e simulazioni di tutti gli studenti
              </p>
            </div>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              {[
                { label: "Totali",        value: totale        },
                { label: "Consegnate",    value: consegnate    },
                { label: "In corso",      value: inCorso       },
                { label: "Esercitazioni", value: esercitazioni },
                { label: "Simulazioni",   value: simulazioni   },
              ].map(({ label, value }) => (
                <div key={label} style={{
                  background: "rgba(255,255,255,.12)", backdropFilter: "blur(8px)",
                  border: "1px solid rgba(255,255,255,.15)", borderRadius: "var(--radius-md)",
                  padding: "10px 16px", textAlign: "center",
                }}>
                  <span style={{ fontSize: "clamp(1.1rem,2.5vw,1.4rem)", fontWeight: 800, display: "block" }}>{value}</span>
                  <span style={{ fontSize: ".65rem", textTransform: "uppercase", letterSpacing: ".5px", opacity: .8 }}>{label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* ── Tabella sessioni ── */}
          <div>
            <div className="section-header">
              <h2 className="section-title">Tutte le sessioni</h2>
              <span style={{ fontSize: ".85rem", color: "var(--text-muted)" }}>
                {filteredSessioni.length} / {sessioni.length}
              </span>
            </div>

            <div className="admin-table-card">

              {/* Toolbar */}
              <div className="admin-toolbar" style={{ flexWrap: "wrap", gap: 12 }}>
                <div className="admin-search">
                  <input
                    placeholder="Cerca per nome, cognome o email..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                  />
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {/* Filtro tipo */}
                  <select
                    className="form-input"
                    style={{ width: "auto", minWidth: 160 }}
                    value={tipoFilter}
                    onChange={e => setTipoFilter(e.target.value)}
                  >
                    <option value="">Tutti i tipi</option>
                    <option value="ESERCITAZIONE">Esercitazioni</option>
                    <option value="ESAME">Simulazioni</option>
                  </select>
                  {/* Filtro stato */}
                  <select
                    className="form-input"
                    style={{ width: "auto", minWidth: 140 }}
                    value={statoFilter}
                    onChange={e => setStatoFilter(e.target.value)}
                  >
                    <option value="">Tutti gli stati</option>
                    <option value="1">Consegnate</option>
                    <option value="0">In corso</option>
                  </select>
                  {(search || tipoFilter || statoFilter) && (
                    <button
                      className="btn btn-ghost"
                      style={{ padding: "6px 10px" }}
                      onClick={() => { setSearch(""); setTipoFilter(""); setStatoFilter(""); }}
                      title="Rimuovi filtri"
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: 16 }}>filter_alt_off</span>
                    </button>
                  )}
                </div>
              </div>

              {filteredSessioni.length === 0 ? (
                <div style={{ textAlign: "center", padding: "3rem", color: "var(--text-muted)" }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 44, display: "block", marginBottom: 10 }}>assignment_late</span>
                  {sessioni.length === 0 ? "Nessuna sessione ancora." : "Nessun risultato per i filtri selezionati."}
                </div>
              ) : (
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th style={{ minWidth: 180 }}>Studente</th>
                      <th>Tipo</th>
                      <th>Stato</th>
                      <th>Inizio</th>
                      <th>Fine</th>
                      <th>Scadenza</th>
                      <th>Eserc.</th>
                      <th>Risposte</th>
                      <th>Punteggio</th>
                      <th style={{ textAlign: "right" }}>Azioni</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSessioni.map(s => {
                      // Punteggio medio: mostrato solo se consegnata e ci sono risposte
                      const punteggioMedio = s.punteggio_medio !== null && s.punteggio_medio !== undefined
                        ? Number(s.punteggio_medio)
                        : null;

                      return (
                        <tr key={s.id}>
                          <td style={{ padding: "13px 12px" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              <div style={{
                                width: 30, height: 30, borderRadius: "50%",
                                background: "var(--primary-light)", color: "var(--primary)",
                                display: "flex", alignItems: "center", justifyContent: "center",
                                fontWeight: 800, fontSize: ".75rem", flexShrink: 0,
                              }}>
                                {(s.nome?.[0] ?? "") + (s.cognome?.[0] ?? "")}
                              </div>
                              <div>
                                <div style={{ fontWeight: 600, fontSize: ".9rem" }}>{s.nome} {s.cognome}</div>
                                <div style={{ fontSize: ".72rem", color: "var(--text-muted)" }}>{s.email}</div>
                              </div>
                            </div>
                          </td>
                          <td style={{ padding: "13px 12px" }}><SessioneTipoBadge tipo={s.tipo} /></td>
                          <td style={{ padding: "13px 12px" }}><StatoBadge consegnata={s.consegnata} /></td>
                          <td style={{ padding: "13px 12px", fontSize: ".8rem", color: "var(--text-muted)", whiteSpace: "nowrap" }}>
                            {formattaDataOra(s.data_ora_inizio)}
                          </td>
                          <td style={{ padding: "13px 12px", fontSize: ".8rem", color: "var(--text-muted)", whiteSpace: "nowrap" }}>
                            {s.data_ora_fine ? formattaDataOra(s.data_ora_fine) : "—"}
                          </td>
                          <td style={{ padding: "13px 12px", fontSize: ".8rem", whiteSpace: "nowrap",
                            color: s.data_ora_scadenza && new Date(s.data_ora_scadenza) < new Date() && !s.consegnata
                              ? "var(--accent-danger)" : "var(--text-muted)" }}>
                            {s.data_ora_scadenza ? formattaDataOra(s.data_ora_scadenza) : "—"}
                          </td>
                          <td style={{ padding: "13px 12px", textAlign: "center", fontWeight: 600 }}>
                            {s.num_esercizi}
                          </td>
                          <td style={{ padding: "13px 12px", textAlign: "center", color: "var(--text-muted)" }}>
                            {s.num_risposte} / {s.num_esercizi}
                          </td>
                          <td style={{ padding: "13px 12px" }}>
                            <PunteggioChip punteggio={s.consegnata ? punteggioMedio : null} />
                          </td>
                          <td style={{ padding: "13px 12px" }}>
                            <div style={{ display: "flex", justifyContent: "flex-end", gap: 6 }}>
                              <button
                                className="btn btn-secondary"
                                style={{ padding: "6px 12px", fontSize: ".82rem" }}
                                onClick={() => openSessioneDetail(s)}
                                title="Visualizza dettaglio"
                              >
                                <span className="material-symbols-outlined" style={{ fontSize: 15, verticalAlign: "middle", marginRight: 3 }}>visibility</span>
                                Dettaglio
                              </button>
                              <button
                                className="btn btn-ghost"
                                style={{ padding: "6px 10px", color: "var(--accent-danger)" }}
                                onClick={() => confirmDeleteSessione(s)}
                                title="Elimina sessione"
                              >
                                <span className="material-symbols-outlined" style={{ fontSize: 15 }}>delete</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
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

import React, { useState, useEffect, useRef } from "react";
import RichTextEditor from "./RichTextEditor";
import ImagePickerModal from "./ImagePickerModal";
import MathText from "./MathText.jsx";
import LatexFieldTools from "./latex/LatexFieldTools";
import { imageRef } from "./imageApi";

// ─────────────────────────────────────────────────────────────────────────────
// Mappa tipi domanda (id DB → metadati UI)
// ─────────────────────────────────────────────────────────────────────────────
const TIPI = {
  1: { id: 1, label: "Codice",          icon: "code",                   desc: "Soluzione in JS/TS con test automatici" },
  2: { id: 2, label: "Scelta singola",  icon: "radio_button_checked",   desc: "Una sola risposta corretta" },
  3: { id: 3, label: "Scelta multipla", icon: "check_box",              desc: "Una o più risposte corrette" },
  4: { id: 4, label: "Risposta aperta", icon: "edit_note",              desc: "Testo libero, valutazione manuale" },
  5: { id: 5, label: "Completamento",   icon: "text_fields",            desc: "Riempire spazi con [input] nel testo" },
  7: { id: 7, label: "Scelta select",   icon: "arrow_drop_down_circle", desc: "Menu a tendina con [select] nel testo" },
};

// Tipi che usano opzioni_risposta
const USES_OPTIONS = [2, 3, 5, 7];
// Tipi con unica risposta corretta (radio, non checkbox)
const SINGLE_CORRECT = [2, 7];

// ─────────────────────────────────────────────────────────────────────────────
// Stili overlay / card (non toccano colori, usano variabili CSS del progetto)
// ─────────────────────────────────────────────────────────────────────────────
const overlayStyle = {
  position: "fixed", inset: 0,
  background: "rgba(9,13,22,.78)",
  backdropFilter: "blur(4px)",
  display: "flex", alignItems: "center", justifyContent: "center",
  zIndex: 300, padding: "20px",
};

const cardStyle = {
  background: "var(--bg-secondary)",
  border: "1px solid var(--border-color)",
  borderRadius: "var(--radius-lg)",
  width: "100%", maxWidth: "860px",
  maxHeight: "92vh",
  display: "flex", flexDirection: "column",
  boxShadow: "var(--shadow-lg)",
  overflow: "hidden",
};

const headerStyle = {
  display: "flex", justifyContent: "space-between", alignItems: "center",
  padding: "18px 24px",
  borderBottom: "1px solid var(--border-color)",
  flexShrink: 0,
  background: "var(--bg-primary)",
};

const footerStyle = {
  padding: "16px 24px",
  borderTop: "1px solid var(--border-color)",
  display: "flex", justifyContent: "flex-end", gap: 12,
  flexShrink: 0,
  background: "var(--bg-primary)",
};

// ─────────────────────────────────────────────────────────────────────────────
// COMPONENTE PRINCIPALE
// Props:
//   materiaId     – id materia (string)
//   esercizioId   – null = crea nuovo, number = modifica esistente
//   tags          – array di tag disponibili per la materia
//   onClose       – callback chiusura
//   onSaved       – callback dopo salvataggio riuscito (riceve il payload risposta)
// ─────────────────────────────────────────────────────────────────────────────
export default function ExerciseModal({ materiaId, esercizioId, tags, onClose, onSaved }) {

  // "type" = selezione tipo (solo per creazione) | "form" = form effettivo
  const [step, setStep]               = useState(esercizioId ? "form" : "type");
  const [selectedType, setSelectedType] = useState(null);

  // Campi comuni
  const [titolo, setTitolo]   = useState("");
  const [testo, setTesto]     = useState("");
  const [tipoEx, setTipoEx]   = useState("PUBBLICO");   // PUBBLICO | ESAME
  const [lang, setLang]       = useState("javascript"); // solo per CODICE
  const [evalComplex, setEvalComplex]       = useState(0); // solo per CODICE - spunta valutazione complessità

  // Tag
  const [selectedTagIds, setSelectedTagIds] = useState([]);
  const [nuovoTagNome, setNuovoTagNome]     = useState("");
  const [tagSearch, setTagSearch]           = useState("");

  // Opzioni risposta  [{testo_opzione, corretta}]
  const [opzioni, setOpzioni] = useState([{ testo_opzione: "", corretta: false }]);

  // Test case  [{nome_test, codice_test, visibile}]
  const [testCases, setTestCases] = useState([{ nome_test: "", codice_test: "", visibile: true }]);

  const [saving, setSaving]             = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [error, setError]               = useState("");

  const [isComposito, setIsComposito] = useState(false);
  const [modalitaPunteggio, setModalitaPunteggio] = useState("PROPORZIONALE");
  const [figli, setFigli] = useState([]);

  // Immagini nelle sotto-domande: indice della sotto-domanda per cui è aperto il selettore
  const [imagePickerFiglio, setImagePickerFiglio] = useState(null);
  const figliTextareaRefs = useRef({});


  // ── Carica dettaglio in modalità modifica ─────────────────────────────────
  useEffect(() => {
    if (!esercizioId) return;
    setLoadingDetail(true);
    fetch(`/api/manager/esercizi/${esercizioId}`)
      .then(r => r.json())
      .then(data => {
        setSelectedType(data.id_tipo_domanda);
        setTitolo(data.titolo || "");
        setTesto(data.testo  || "");
        setTipoEx(data.tipo  || "PUBBLICO");
        setLang(data.lang    || "javascript");
        setEvalComplex(data.evaluate_complexity || 0);
        setSelectedTagIds(data.tag_ids || []);
        setOpzioni(
          data.opzioni?.length
            ? data.opzioni
            : [{ testo_opzione: "", corretta: false }]
        );
        setTestCases(
          data.test_case?.length
            ? data.test_case
            : [{ nome_test: "", codice_test: "", visibile: true }]
        );
        setIsComposito(!!data.figli?.length);
        setModalitaPunteggio(data.modalita_punteggio || "PROPORZIONALE");
        setFigli(data.figli || []);
      })
      .catch(() => setError("Errore nel caricamento dell'esercizio."))
      .finally(() => setLoadingDetail(false));
  }, [esercizioId]);


  // ── Tag helpers ───────────────────────────────────────────────────────────
  function toggleTag(id) {
    setSelectedTagIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  }

  const filteredTags = tags.filter(t =>
  t.tipo === tipoEx &&
  (!tagSearch || t.nome_tag.toLowerCase().includes(tagSearch.toLowerCase()))
);


  // ── Opzioni helpers ───────────────────────────────────────────────────────
  function addOpzione() {
    setOpzioni(prev => [...prev, { testo_opzione: "", corretta: false }]);
  }

  function removeOpzione(i) {
    if (opzioni.length <= 1) return;
    setOpzioni(prev => prev.filter((_, idx) => idx !== i));
  }

  function updateOpzione(i, field, value) {
    setOpzioni(prev => prev.map((op, idx) => idx === i ? { ...op, [field]: value } : op));
  }

  // Per tipi a risposta singola: radio → solo uno corretto
  function setUnicaCorretta(i) {
    setOpzioni(prev => prev.map((op, idx) => ({ ...op, corretta: idx === i })));
  }


  // ── Test case helpers ─────────────────────────────────────────────────────
  function addTestCase() {
    setTestCases(prev => [...prev, { nome_test: "", codice_test: "", visibile: true }]);
  }

  function removeTestCase(i) {
    if (testCases.length <= 1) return;
    setTestCases(prev => prev.filter((_, idx) => idx !== i));
  }

  function updateTestCase(i, field, value) {
    setTestCases(prev => prev.map((tc, idx) => idx === i ? { ...tc, [field]: value } : tc));
  }


  // ── Sotto-domande helpers ─────────────────────────────────────────────────
  function addFiglio() {
    setFigli(prev => [...prev, {
      titolo: "", testo: "", id_tipo_domanda: 2,
      opzioni: [{ testo_opzione: "", corretta: false }],
    }]);
  }

  function removeFiglio(i) {
    setFigli(prev => prev.filter((_, idx) => idx !== i));
  }

  function updateFiglio(i, field, value) {
    setFigli(prev => prev.map((f, idx) => idx === i ? { ...f, [field]: value } : f));
  }

  function addOpzioneFiglio(i) {
    setFigli(prev => prev.map((f, idx) => idx === i
      ? { ...f, opzioni: [...(f.opzioni || []), { testo_opzione: "", corretta: false }] }
      : f
    ));
  }

  function updateOpzioneFiglio(i, j, field, value) {
    setFigli(prev => prev.map((f, idx) => idx === i
      ? { ...f, opzioni: f.opzioni.map((o, oi) => oi === j ? { ...o, [field]: value } : o) }
      : f
    ));
  }

  // Come setUnicaCorretta, ma per le opzioni di una sotto-domanda
  function setUnicaCorrettaFiglio(i, j) {
    setFigli(prev => prev.map((f, idx) => idx === i
      ? { ...f, opzioni: f.opzioni.map((o, oi) => ({ ...o, corretta: oi === j })) }
      : f
    ));
  }

  function removeOpzioneFiglio(i, j) {
    setFigli(prev => prev.map((f, idx) => idx === i
      ? { ...f, opzioni: f.opzioni.filter((_, oi) => oi !== j) }
      : f
    ));
  }

  // Inserisce <img src="image:ID" /> nel testo della sotto-domanda, nella posizione del cursore
  function insertImageInFiglio(i, img) {
    const ta = figliTextareaRefs.current[i];
    const testoAttuale = figli[i]?.testo || "";
    const start = ta ? ta.selectionStart : testoAttuale.length;
    const end = ta ? ta.selectionEnd : testoAttuale.length;
    const ref = imageRef(img.id);
    updateFiglio(i, "testo", testoAttuale.slice(0, start) + ref + testoAttuale.slice(end));
    requestAnimationFrame(() => {
      if (!ta) return;
      ta.focus();
      ta.selectionStart = ta.selectionEnd = start + ref.length;
    });
  }


  // ── Salvataggio ───────────────────────────────────────────────────────────
  async function handleSave() {
    setError("");

    if (!titolo.trim())  { setError("Il titolo è obbligatorio."); return; }
    if (!testo.trim())   { setError("Il testo è obbligatorio.");  return; }
    if (!selectedTagIds.length && !nuovoTagNome.trim()) {
      setError("Seleziona almeno un tag o creane uno nuovo."); return;
    }

    // Validazione opzioni per i tipi che le richiedono
    // Le opzioni del CONTENITORE contano solo se l'esercizio NON è composito:
    // se è composito, il container non risponde da solo (rispondono i figli).
    if (!isComposito && USES_OPTIONS.includes(selectedType)) {
      const valide = opzioni.filter(o => o.testo_opzione?.trim());
      if (!valide.length) { setError("Aggiungi almeno un'opzione."); return; }
      if (!valide.some(o => o.corretta)) {
        setError("Indica almeno una risposta corretta."); return;
      }
    }

    if (isComposito) {
      if (!figli.length) { setError("Aggiungi almeno una sotto-domanda."); return; }
      for (const f of figli) {
        if (!f.testo?.trim()) { setError("Ogni sotto-domanda deve avere un testo."); return; }
        if (USES_OPTIONS.includes(f.id_tipo_domanda)) {
          const valideF = (f.opzioni || []).filter(o => o.testo_opzione?.trim());
          if (!valideF.length || !valideF.some(o => o.corretta)) {
            setError("Ogni sotto-domanda a scelta deve avere opzioni con almeno una corretta.");
            return;
          }
        }
      }
    }

    setSaving(true);
    const payload = {
      titolo: titolo.trim(),
      testo:  testo.trim(),
      tipo:   tipoEx,
      evaluate_complexity:   evalComplex,
      lang:   selectedType === 1 ? lang : null,
      id_tipo_domanda: selectedType,
      tag_ids:   selectedTagIds,
      nuovo_tag: nuovoTagNome.trim() || null,
      opzioni: (!isComposito && USES_OPTIONS.includes(selectedType))
        ? opzioni.filter(o => o.testo_opzione?.trim())
        : [],
      test_case: selectedType === 1
        ? testCases.filter(tc => tc.codice_test?.trim())
        : [],
      figli: isComposito
        ? figli.map(f => ({ ...f, opzioni: (f.opzioni || []).filter(o => o.testo_opzione?.trim()) }))
        : [],
      modalita_punteggio: isComposito ? modalitaPunteggio : null,
    };

    const url    = esercizioId
      ? `/api/manager/esercizi/${esercizioId}`
      : `/api/manager/materia/${materiaId}/esercizi`;
    const method = esercizioId ? "PUT" : "POST";

    try {
      const r    = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await r.json();
      if (!r.ok) { setError(data.error || "Errore durante il salvataggio."); return; }
      onSaved(data);
    } catch {
      setError("Errore di rete. Riprova.");
    } finally {
      setSaving(false);
    }
  }


  // ════════════════════════════════════════════════════════════════════════════
  // RENDER — Step 1: scelta tipo (solo nuovi esercizi)
  // ════════════════════════════════════════════════════════════════════════════
  if (step === "type") {
    return (
      <div style={overlayStyle}>
        <div style={{ ...cardStyle, maxWidth: 680 }}>

          <div style={headerStyle}>
            <h2 style={{ fontWeight: 800, fontSize: "1.15rem" }}>
              Nuovo esercizio — Scegli il tipo
            </h2>
            <button className="btn btn-ghost" onClick={onClose} style={{ padding: "6px" }}>
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>

          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))",
            gap: 14,
            padding: "28px",
            overflowY: "auto",
          }}>
            {Object.values(TIPI).map(tipo => (
              <button
                key={tipo.id}
                onClick={() => { setSelectedType(tipo.id); setStep("form"); }}
                style={{
                  border: "1px solid var(--border-color)",
                  borderRadius: "var(--radius-md)",
                  padding: "20px 16px",
                  cursor: "pointer",
                  textAlign: "center",
                  background: "var(--bg-primary)",
                  color: "var(--text-primary)",
                  transition: "border-color .15s, background .15s",
                  display: "flex", flexDirection: "column", alignItems: "center", gap: 8,
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.borderColor = "var(--primary)";
                  e.currentTarget.style.background   = "var(--primary-light)";
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.borderColor = "var(--border-color)";
                  e.currentTarget.style.background   = "var(--bg-primary)";
                }}
              >
                <span className="material-symbols-outlined" style={{ fontSize: 34, color: "var(--primary)" }}>
                  {tipo.icon}
                </span>
                <div style={{ fontWeight: 700, fontSize: ".95rem" }}>{tipo.label}</div>
                <div style={{ fontSize: ".78rem", color: "var(--text-muted)", lineHeight: 1.4 }}>{tipo.desc}</div>
              </button>
            ))}
          </div>

        </div>
      </div>
    );
  }


  // ════════════════════════════════════════════════════════════════════════════
  // RENDER — Step 2: form esercizio
  // ════════════════════════════════════════════════════════════════════════════
  const tipoInfo        = TIPI[selectedType];
  const isCodice        = selectedType === 1;
  const isMultipla      = selectedType === 3;
  const isCompletamento = selectedType === 5;
  const usesOptions     = USES_OPTIONS.includes(selectedType);
  const singleCorrect   = SINGLE_CORRECT.includes(selectedType);

  return (
    <div style={overlayStyle}>
      <div style={cardStyle}>

        {/* ── Header ── */}
        <div style={headerStyle}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {!esercizioId && (
              <button className="btn btn-ghost" style={{ padding: "6px" }} onClick={() => setStep("type")}>
                <span className="material-symbols-outlined">arrow_back</span>
              </button>
            )}
            <span className="material-symbols-outlined" style={{ color: "var(--primary)", fontSize: 22 }}>
              {tipoInfo?.icon}
            </span>
            <h2 style={{ fontWeight: 800, fontSize: "1.1rem" }}>
              {esercizioId ? "Modifica esercizio" : "Nuovo esercizio"}{" "}
              <span style={{ color: "var(--text-muted)", fontWeight: 500 }}>— {tipoInfo?.label}</span>
            </h2>
          </div>
          <button className="btn btn-ghost" onClick={onClose} style={{ padding: "6px" }}>
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {/* ── Body scrollabile ── */}
        {loadingDetail ? (
          <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 12, color: "var(--text-muted)" }}>
            <span className="material-symbols-outlined" style={{ fontSize: 40 }}>hourglass_empty</span>
            Caricamento esercizio...
          </div>
        ) : (
          <div style={{ flex: 1, overflowY: "auto", padding: "24px", display: "flex", flexDirection: "column", gap: 22 }}>

            {/* ── Titolo + Visibilità + Lang ── */}
            <div className="form-row">
              <div className="form-group" style={{ flex: 2 }}>
                <label className="form-label">Titolo</label>
                <input
                  className="form-input"
                  value={titolo}
                  onChange={e => setTitolo(e.target.value)}
                  placeholder="Titolo dell'esercizio"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Visibilità</label>
                <select className="form-input" value={tipoEx} onChange={e => setTipoEx(e.target.value)}>
                  <option value="PUBBLICO">Pubblico (esercitazione)</option>
                  <option value="ESAME">Esame (nascosto)</option>
                </select>
              </div>

              {isCodice && (
  <div className="form-group">
    <label className="form-label">Linguaggio</label>
    <select className="form-input" value={lang} onChange={e => setLang(e.target.value)}>
      <option value="javascript">JavaScript</option>
      <option value="typescript">TypeScript</option>
    </select>

    <label className="form-check">
      <input
        type="checkbox"
        className="form-check-input"
        checked={evalComplex === 1}
        onChange={e => setEvalComplex(e.target.checked ? 1 : 0)}
      />
      Valutazione complessità
    </label>
  </div>
)}
            </div>

            {/* ── Testo ── */}
            <div className="form-group">
              <label className="form-label">
                Testo dell'esercizio
                {isCompletamento && (
                  <span style={{ color: "var(--text-muted)", fontWeight: 400, marginLeft: 8, fontSize: ".85rem" }}>
                    — Usa <code>[input]</code> dove lo studente deve completare
                  </span>
                )}
                {selectedType === 7 && (
                  <span style={{ color: "var(--text-muted)", fontWeight: 400, marginLeft: 8, fontSize: ".85rem" }}>
                    — Usa <code>[select]</code> dove apparirà il menu a tendina
                  </span>
                )}
                {!isCompletamento && selectedType !== 7 && (
                  <span style={{ color: "var(--text-muted)", fontWeight: 400, marginLeft: 8, fontSize: ".85rem" }}>
                    — Supporta HTML
                  </span>
                )}
              </label>
              <RichTextEditor
  value={testo}
  onChange={setTesto}
  materiaId={materiaId}
  placeholder={
    isCompletamento
      ? "Es: Un oggetto è una [input] da chiavi a valori."
      : selectedType === 7
      ? "Es: JavaScript è un linguaggio [select]."
      : "Descrizione e testo dell'esercizio..."
  }
/>
            </div>

            {/* ── Tag ── */}
            <div className="form-group">
              <label className="form-label">
                Tag
                <span style={{ color: "var(--accent-danger)", marginLeft: 3 }}>*</span>
                <span style={{ color: "var(--text-muted)", fontWeight: 400, fontSize: ".82rem", marginLeft: 8 }}>
                  (almeno uno obbligatorio)
                </span>
              </label>

              {tags.length > 6 && (
                <input
                  className="form-input"
                  style={{ marginBottom: 10 }}
                  placeholder="Cerca tag..."
                  value={tagSearch}
                  onChange={e => setTagSearch(e.target.value)}
                />
              )}

              <div className="tags-container" style={{ marginBottom: 12 }}>
                {filteredTags.map(t => (
                  <span
                    key={t.id}
                    className={`tag-pill ${selectedTagIds.includes(t.id) ? "selected" : ""}`}
                    onClick={() => toggleTag(t.id)}
                  >
                    {t.nome_tag}
                  </span>
                ))}
                {filteredTags.length === 0 && (
                  <span style={{ fontSize: ".85rem", color: "var(--text-muted)" }}>
                    Nessun tag trovato.
                  </span>
                )}
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span className="material-symbols-outlined" style={{ fontSize: 16, color: "var(--text-muted)", flexShrink: 0 }}>
                  add_circle
                </span>
                <input
                  className="form-input"
                  placeholder="Oppure crea nuovo tag..."
                  value={nuovoTagNome}
                  onChange={e => setNuovoTagNome(e.target.value)}
                />
              </div>
            </div>

            {/* ── Opzioni risposta (tipi 2, 3, 5, 7) ── */}
            {usesOptions && (
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                  <label className="form-label" style={{ margin: 0 }}>
                    {isCompletamento
                      ? "Risposte attese (una per ogni [input])"
                      : "Opzioni di risposta"}
                  </label>
                  <button
                    className="btn btn-secondary"
                    onClick={addOpzione}
                    style={{ padding: "6px 14px", fontSize: ".85rem" }}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: 16, verticalAlign: "middle", marginRight: 4 }}>add</span>
                    Aggiungi
                  </button>
                </div>

                <LatexFieldTools>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {opzioni.map((op, i) => (
                    <div key={i} style={{ display: "flex", alignItems: "center", gap: 8 }}>

                      {/* Indicator risposta corretta */}
                      {isMultipla || isCompletamento ? (
                        <input
                          type="checkbox"
                          checked={!!op.corretta}
                          onChange={e => updateOpzione(i, "corretta", e.target.checked)}
                          title="Corretta"
                          className="form-check-input"
                        />
                      ) : (
                        <input
                          type="radio"
                          checked={!!op.corretta}
                          onChange={() => setUnicaCorretta(i)}
                          title="Corretta"
                          className="form-check-input"
                        />
                      )}

                      <input
                        className="form-input"
                        style={{ flex: 1 }}
                        value={op.testo_opzione}
                        onChange={e => updateOpzione(i, "testo_opzione", e.target.value)}
                        placeholder={
                          isCompletamento
                            ? `Risposta attesa ${i + 1}`
                            : `Opzione ${i + 1}`
                        }
                      />

                      <button
                        className="btn btn-ghost"
                        onClick={() => removeOpzione(i)}
                        disabled={opzioni.length <= 1}
                        style={{ padding: "6px", color: opzioni.length > 1 ? "var(--accent-danger)" : "var(--text-muted)", flexShrink: 0 }}
                        title="Rimuovi"
                      >
                        <span className="material-symbols-outlined" style={{ fontSize: 18 }}>delete</span>
                      </button>
                    </div>
                  ))}
                </div>
                </LatexFieldTools>

                <div style={{ fontSize: ".78rem", color: "var(--text-muted)", marginTop: 8, display: "flex", alignItems: "center", gap: 4 }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 14 }}>info</span>
                  {isMultipla
                    ? "Spunta tutte le risposte corrette."
                    : isCompletamento
                    ? "Spunta la risposta attesa (maiuscole e spazi in più non contano)."
                    : "Seleziona l'unica risposta corretta con il radio."}
                </div>
              </div>
            )}

            {/* ── Esercizio composito (sotto-domande) ── */}
            <div style={{ borderTop: "1px solid var(--border-color)", paddingTop: 16, marginTop: 4 }}>
              <label className="form-check">
                <input
                  type="checkbox"
                  className="form-check-input"
                  checked={isComposito}
                  onChange={e => setIsComposito(e.target.checked)}
                />
                <span className="form-label" style={{ margin: 0 }}>
                  Esercizio composito (più sotto-domande in un unico esercizio)
                </span>
              </label>

              {isComposito && (
                <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 16 }}>

                  <div>
                    <label className="form-label">Modalità di punteggio</label>
                    <select
                      className="form-input"
                      value={modalitaPunteggio}
                      onChange={e => setModalitaPunteggio(e.target.value)}
                    >
                      <option value="PROPORZIONALE">Proporzionale (es. 3/4 corrette = 0.75)</option>
                      <option value="TUTTO_O_NIENTE">Tutto o niente</option>
                    </select>
                  </div>

                  {figli.map((f, i) => (
                    <div key={i} style={{ border: "1px solid var(--border-color)", borderRadius: "var(--radius-md)", padding: 14 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                        <strong>Sotto-domanda {i + 1}</strong>
                        <button className="btn btn-ghost" onClick={() => removeFiglio(i)} title="Rimuovi">
                          <span className="material-symbols-outlined" style={{ fontSize: 18, color: "var(--accent-danger)" }}>delete</span>
                        </button>
                      </div>

                      <select
                        className="form-input"
                        style={{ marginBottom: 8 }}
                        value={f.id_tipo_domanda}
                        onChange={e => updateFiglio(i, "id_tipo_domanda", Number(e.target.value))}
                      >
                        {Object.values(TIPI).filter(t => t.id !== 1).map(t => (
                          <option key={t.id} value={t.id}>{t.label}</option>
                        ))}
                      </select>

                      <LatexFieldTools>
                      <textarea
                        ref={el => { figliTextareaRefs.current[i] = el; }}
                        className="form-input"
                        style={{ width: "100%", minHeight: 60, marginBottom: 8 }}
                        placeholder="Testo della sotto-domanda"
                        value={f.testo}
                        onChange={e => updateFiglio(i, "testo", e.target.value)}
                      />

                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8, flexWrap: "wrap" }}>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ padding: "4px 10px", fontSize: ".8rem" }}
                          onClick={() => setImagePickerFiglio(i)}
                          title="Inserisce <img src=&quot;image:ID&quot; /> nella posizione del cursore"
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: 16, verticalAlign: "middle", marginRight: 4 }}>image</span>
                          Immagine
                        </button>
                        <span style={{ fontSize: ".75rem", color: "var(--text-muted)" }}>
                          Inserisce il riferimento all'immagine nella posizione del cursore.
                        </span>
                      </div>

                      {/* Anteprima quando il testo contiene immagini o formule */}
                      {/<img\b|\$/i.test(f.testo || "") && (
                        <div style={{
                          border: "1px dashed var(--border-color)", borderRadius: "var(--radius-sm)",
                          padding: "8px 10px", marginBottom: 8, fontSize: ".9rem",
                        }}>
                          <div style={{ fontSize: ".7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".5px", color: "var(--text-muted)", marginBottom: 4 }}>
                            Anteprima
                          </div>
                          <MathText html={f.testo} />
                        </div>
                      )}

                      {USES_OPTIONS.includes(f.id_tipo_domanda) && (
                        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                          {(f.opzioni || []).map((op, j) => (
                            <div key={j} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              <input
                                type={SINGLE_CORRECT.includes(f.id_tipo_domanda) ? "radio" : "checkbox"}
                                className="form-check-input"
                                checked={!!op.corretta}
                                onChange={e => SINGLE_CORRECT.includes(f.id_tipo_domanda)
                                  ? setUnicaCorrettaFiglio(i, j)
                                  : updateOpzioneFiglio(i, j, "corretta", e.target.checked)}
                                title="Corretta"
                              />
                              <input
                                className="form-input"
                                style={{ flex: 1 }}
                                value={op.testo_opzione}
                                onChange={e => updateOpzioneFiglio(i, j, "testo_opzione", e.target.value)}
                                placeholder={`Opzione ${j + 1}`}
                              />
                              <button className="btn btn-ghost" onClick={() => removeOpzioneFiglio(i, j)}>
                                <span className="material-symbols-outlined" style={{ fontSize: 16 }}>close</span>
                              </button>
                            </div>
                          ))}
                          <button
                            className="btn btn-secondary"
                            style={{ padding: "4px 10px", fontSize: ".8rem", alignSelf: "flex-start" }}
                            onClick={() => addOpzioneFiglio(i)}
                          >
                            + Opzione
                          </button>
                        </div>
                      )}
                      </LatexFieldTools>
                    </div>
                  ))}

                  <button className="btn btn-secondary" onClick={addFiglio} style={{ alignSelf: "flex-start" }}>
                    <span className="material-symbols-outlined" style={{ fontSize: 16, verticalAlign: "middle", marginRight: 4 }}>add</span>
                    Aggiungi sotto-domanda
                  </button>
                </div>
              )}
            </div>

            {/* ── Test case (tipo 1 - CODICE) ── */}
            {isCodice && (
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                  <label className="form-label" style={{ margin: 0 }}>Test case</label>
                  <button
                    className="btn btn-secondary"
                    onClick={addTestCase}
                    style={{ padding: "6px 14px", fontSize: ".85rem" }}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: 16, verticalAlign: "middle", marginRight: 4 }}>add</span>
                    Aggiungi test
                  </button>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  {testCases.map((tc, i) => (
                    <div
                      key={i}
                      style={{
                        border: "1px solid var(--border-color)",
                        borderLeft: "3px solid var(--primary)",
                        borderRadius: "var(--radius-sm)",
                        padding: "16px",
                        background: "var(--bg-primary)",
                      }}
                    >
                      {/* Intestazione test case */}
                      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12, flexWrap: "wrap" }}>
                        <span style={{ fontWeight: 700, color: "var(--text-muted)", fontSize: ".8rem", minWidth: 56 }}>
                          TEST {i + 1}
                        </span>
                        <input
                          className="form-input"
                          style={{ flex: 1, minWidth: 140 }}
                          value={tc.nome_test}
                          onChange={e => updateTestCase(i, "nome_test", e.target.value)}
                          placeholder="Nome del test (es: Caso base)"
                        />
                        <label className="form-check">
                          <input
                            type="checkbox"
                            className="form-check-input"
                            checked={!!tc.visibile}
                            onChange={e => updateTestCase(i, "visibile", e.target.checked)}
                          />
                          Visibile allo studente
                        </label>
                        <button
                          className="btn btn-ghost"
                          onClick={() => removeTestCase(i)}
                          disabled={testCases.length <= 1}
                          style={{ padding: "6px", color: testCases.length > 1 ? "var(--accent-danger)" : "var(--text-muted)", flexShrink: 0 }}
                          title="Rimuovi test"
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>delete</span>
                        </button>
                      </div>

                      {/* Codice test */}
                      <textarea
                        className="form-input"
                        value={tc.codice_test}
                        onChange={e => updateTestCase(i, "codice_test", e.target.value)}
                        rows={5}
                        placeholder={`// Esempio (JavaScript):\nvar result = myFunction(1, 2);\nassert.equal(result, 3);\n\n// Esempio (TypeScript):\nassert.deepEqual(myObj, { key: "value" });`}
                        style={{ fontFamily: "monospace", fontSize: ".85rem", resize: "vertical" }}
                      />
                    </div>
                  ))}
                </div>

                <div style={{ fontSize: ".78rem", color: "var(--text-muted)", marginTop: 8, display: "flex", alignItems: "center", gap: 4 }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 14 }}>info</span>
                  Usa <code style={{ fontFamily: "monospace" }}>assert</code> per i controlli. I test non visibili vengono eseguiti ma non mostrati allo studente.
                </div>
              </div>
            )}

            {/* ── Errore ── */}
            {error && (
              <div style={{
                background: "color-mix(in srgb, var(--accent-danger) 9%, transparent)",
                border: "1px solid color-mix(in srgb, var(--accent-danger) 27%, transparent)",
                borderLeft: "4px solid var(--accent-danger)",
                borderRadius: "var(--radius-sm)",
                padding: "10px 14px",
                color: "var(--accent-danger)",
                fontSize: ".9rem",
                display: "flex", alignItems: "center", gap: 8,
              }}>
                <span className="material-symbols-outlined" style={{ fontSize: 18, flexShrink: 0 }}>error</span>
                {error}
              </div>
            )}

          </div>
        )}

        {/* ── Selettore immagini per le sotto-domande ── */}
        {imagePickerFiglio !== null && (
          <ImagePickerModal
            materiaId={materiaId}
            onClose={() => setImagePickerFiglio(null)}
            onSelect={img => {
              insertImageInFiglio(imagePickerFiglio, img);
              setImagePickerFiglio(null);
            }}
          />
        )}

        {/* ── Footer ── */}
        <div style={footerStyle}>
          <button className="btn btn-ghost" onClick={onClose}>Annulla</button>
          <button
            className="btn btn-primary"
            onClick={handleSave}
            disabled={saving || loadingDetail}
          >
            {saving
              ? "Salvataggio..."
              : esercizioId
              ? "Salva modifiche"
              : "Crea esercizio"}
          </button>
        </div>

      </div>
    </div>
  );
}

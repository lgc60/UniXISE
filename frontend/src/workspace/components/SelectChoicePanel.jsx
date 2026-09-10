import React, { useState, useEffect, useRef } from 'react';
import MathText from './MathText.jsx';


/**
 * COMPONENTE: Completamento a Singolo Menu a Tendina (id_tipo_domanda = 6)
 */
export default function SelectChoicePanel({ exercise, selectedValue, onSave, onChange, rev = false, isCorrect = null }) {
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(true);

  // Recupero delle opzioni reali dal backend Express
  useEffect(() => {
    setLoading(true);
    fetch(`/api/esercizi/${exercise.id}/opzioni`)
      .then(res => {
        if (!res.ok) throw new Error("Impossibile recuperare le opzioni");
        return res.json();
      })
      .then(data => {
        setOptions(data);
        setLoading(false);
      })
      .catch(() => {
        setOptions([]);
        setLoading(false);
      });
  }, [exercise.id]);

  if (loading) {
    return <div className="console-output empty">Caricamento opzioni del menu in corso...</div>;
  }

  // Scomposizione precisa basata sul tag richiesto [select]
  const placeholderRegex = /\[select\]/;
  const textParts = exercise.testo.split(placeholderRegex);

  return (
    <div className="feedback-container-card">
      <div className="tabs-nav">
        <div className="tab-button active">Seleziona l'opzione corretta</div>
      </div>
      <div className="tabs-content">
        <h2 className="quiz-panel-title">Scegli la parola mancante dal menu per completare il testo:</h2>
        
        <div className="quiz-container completion-text-block" style={{ lineHeight: '2.5', fontSize: '16px', padding: '16px' }}>
          {/* Prima parte del testo */}
          <MathText html={textParts[0]} />
          
          {/* Menu a tendina iniettato al posto di [select] */}
          {textParts.length > 1 && (
            <select
              className="quiz-select-input"
              value={selectedValue || ""}
              onChange={(e) => onChange(e.target.value)}
              disabled={rev}
            >
              <option value="" disabled>-- Seleziona --</option>
              {options.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.testo_opzione}
                </option>
              ))}
            </select>
          )}

          {/* Segno di corretto/errato, solo in revisione */}
          {rev && isCorrect !== null && (
            <span
              className={`material-symbols-outlined quiz-rev-mark ${isCorrect ? 'correct' : 'incorrect'}`}
              title={isCorrect ? 'Risposta corretta' : 'Risposta errata'}
            >
              {isCorrect ? 'check_circle' : 'cancel'}
            </span>
          )}

          {/* Seconda parte del testo */}
          {textParts.length > 1 && <MathText html={textParts[1]} />}
        </div>

        <div className="quiz-actions" style={{ marginTop: '24px' }}>
          {
            // se la revisione non è attivata, attiva il bottone per salvataggio risposta
            (!rev) && (
              <button className="btn btn-primary" onClick={onSave}>
            Salva risposta
          </button>
            )
          }
        </div>
      </div>
    </div>
  );
}
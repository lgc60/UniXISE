import React, { useState, useEffect, useRef } from 'react';
import MathText from './MathText.jsx';

/**
 * COMPONENTE: Scelta Singola (id_tipo_domanda = 2)
 */
export default function SingleChoicePanel({ exercise, selectedValue, onSave, onChange, rev = false }) {
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/esercizi/${exercise.id}/opzioni`)
      .then(res => res.json())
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
    return <div className="console-output empty">Caricamento opzioni in corso...</div>;
  }

  return (
    <div className="feedback-container-card">
      <div className="tabs-nav">
        <div className="tab-button active">Compila risposta</div>
      </div>
      <div className="tabs-content">
        <h2 className="quiz-panel-title">Seleziona una risposta:</h2>
        <div className="quiz-container">
          {options.map((opt) => (
            <div
              key={opt.id}
              className={`quiz-option ${selectedValue === String(opt.id) ? 'selected' : ''}`}
              onClick={() => onChange(String(opt.id))}
            >
              <input
                className="quiz-input-choice"
                type="radio"
                name={`singleChoice-${exercise.id}`}
                value={opt.id}
                checked={selectedValue === String(opt.id)}
                disabled={rev}
              />
              <span className="quiz-option-text"><MathText html={opt.testo_opzione} /></span>
            </div>
          ))}
        </div>
        <div className="quiz-actions">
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
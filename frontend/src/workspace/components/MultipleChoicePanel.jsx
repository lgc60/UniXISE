import React, { useState, useEffect, useRef } from 'react';
import MathText from './MathText.jsx';

/**
 * COMPONENTE: Scelta Multipla (id_tipo_domanda = 3)
 */
export default function MultipleChoicePanel({ exercise, selectedValues = [], onSave, onChange, rev = false, correctAnswers = [] }) {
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

  const handleCheckboxChange = (id) => {
    const stringId = String(id);
    let newValues;
    if (selectedValues.includes(stringId)) {
      newValues = selectedValues.filter(val => val !== stringId);
    } else {
      newValues = [...selectedValues, stringId];
    }
    onChange(newValues);
  };

  if (loading) {
    return <div className="console-output empty">Caricamento opzioni in corso...</div>;
  }

  return (
    <div className="feedback-container-card">
      <div className="tabs-nav">
        <div className="tab-button active">Compila risposta</div>
      </div>
      <div className="tabs-content">
        <h2 className="quiz-panel-title">Seleziona una o più risposte:</h2>
        <div className="quiz-container">
        
          {options.map((opt) => {

  const isChecked =
    selectedValues.includes(String(opt.id));

  const isCorrect =
    rev &&
    correctAnswers.includes(String(opt.id));

  return (
    <div
      key={opt.id}
      className={`quiz-option ${
        isChecked ? 'selected' : ''
      } ${
        isCorrect ? 'correct' : ''
      }`}
      onClick={() => handleCheckboxChange(opt.id)}
    >
      <input
        className="quiz-input-choice"
        type="checkbox"
        checked={isChecked}
        disabled={rev}
        readOnly
      />

      <span className="quiz-option-text">
        <MathText html={opt.testo_opzione} />
      </span>
    </div>
  );
})}

        </div>
        <div className="quiz-actions">
          {
            // se la revisione non è attivata, attiva il bottone salva risposta
            (!rev) && (<button className="btn btn-primary" onClick={onSave}>
            Salva risposta
          </button>)
          }
        </div>
      </div>
    </div>
  );
}
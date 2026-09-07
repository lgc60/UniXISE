import React, { useState, useEffect, useRef } from 'react';
import MathText from './MathText.jsx';


/**
 * COMPONENTE: Risposta Aperta (id_tipo_domanda = 4)
 */
export default function OpenAnswerPanel({ exercise, value = "", onSave, onChange, rev = false }) {
  return (
    <div className="feedback-container-card">
      <div className="tabs-nav">
        <div className="tab-button active">Compila risposta</div>
      </div>
      <div className="tabs-content">
        <h2 className="quiz-panel-title">Inserisci la risposta:</h2>
        <div className="quiz-container">
          <textarea
            className="quiz-fill-input"
            rows="8"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Scrivi qui la tua risposta..."
            disabled={rev}
          ></textarea>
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
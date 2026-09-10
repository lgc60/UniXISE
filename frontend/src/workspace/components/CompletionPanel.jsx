import React, { useState, useEffect, useRef } from 'react';


/**
 * COMPONENTE: Completamento a Singolo Input Testuale (id_tipo_domanda = 5)
 */
export default function CompletionPanel({ exercise, selectedAnswers = "", onSave, onChange, rev = false, isCorrect = null }) {
  // Segnaposto standard per l'unico input richiesto
  const placeholderRegex = /\[input\]|___/;
  
  // Dividiamo il testo in due parti (prima e dopo il campo di inserimento)
  const textParts = exercise.testo.split(placeholderRegex);

  return (
    <div className="feedback-container-card">
      <div className="tabs-nav">
        <div className="tab-button active">Riempi il campo mancante</div>
      </div>
      <div className="tabs-content">
        <h2 className="quiz-panel-title">Completa la frase digitando la risposta corretta:</h2>
        
        <div className="quiz-container completion-text-block" style={{ lineHeight: '2.5', fontSize: '16px', padding: '16px' }}>
          {/* Prima parte del testo */}
          <span dangerouslySetInnerHTML={{ __html: textParts[0] }} />
          
          {/* L'unico input testuale dell'esercizio */}
          {textParts.length > 1 && (
            <input
              type="text"
              className="quiz-completion-input"
              value={selectedAnswers}
              onChange={(e) => onChange(e.target.value)}
              disabled={rev}
              placeholder="Scrivi qui..."  />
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
          {textParts.length > 1 && <span dangerouslySetInnerHTML={{ __html: textParts[1] }} />}
        </div>

        <div className="quiz-actions" style={{ marginTop: '24px' }}>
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
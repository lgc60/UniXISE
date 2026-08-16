import React, { useState, useEffect, useRef } from 'react';

/**
 * COMPONENTE: Esercizi Tabs (Navigazione in alto)
 */
export default function ExerciseTabs({ exercises, currentIdx, onSelect, onPrev, onNext, rev = false }) {

  
  return (
    <nav className="exercise-selector-container">
      <div className="exercise-tabs">
        {exercises.map((ex, index) => {

          // determina se l'esercizio ha una risposta salvata
          const isAnswered = ex.answered;

          var tab_badge_class = "success"
          switch (ex.valutazione) {
              case "ERRATA":
              tab_badge_class = "unsuccess"
              break;

              case "PARZIALMENTE_CORRETTA":
               tab_badge_class = "pending"
                break;

              case "NON_VALUTABILE":
                tab_badge_class = "unstarted"
                break;
  
            default:
              break;
  } 

          return (
            <button
              key={ex.id || index}
              className={`exercise-tab-btn ${index === currentIdx ? 'active' : ''}`}
              onClick={() => onSelect(index)}
            >
              {
                // se la revisione è attiva, contrassegna il badge a seconda della correttezza della risposta
                rev ? (<span className={`tab-badge ${tab_badge_class}`}></span>) :
                // altrimenti, segui la logica del completamento dell'esercizio
                (<span className={`tab-badge ${isAnswered ? 'success' : 'unstarted'}`}></span>)
              }
              Esercizio {index + 1}
            </button>
          );
        })}
      </div>

      <div className="quick-navigation">
        <button
          className="btn-nav-arrow"
          disabled={currentIdx === 0}
          onClick={onPrev}
        >
          &larr; Precedente
        </button>
        <button
          className="btn-nav-arrow"
          disabled={currentIdx === exercises.length - 1}
          onClick={onNext}
        >
          Successivo &rarr;
        </button>
      </div>
    </nav>
  );
}
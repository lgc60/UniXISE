import React from 'react';
import SingleChoicePanel from './SingleChoicePanel.jsx';
import MultipleChoicePanel from './MultipleChoicePanel.jsx';
import OpenAnswerPanel from './OpenAnswerPanel.jsx';
import CompletionPanel from './CompletionPanel.jsx';
import SelectChoicePanel from './SelectChoicePanel.jsx';
import MathText from './MathText.jsx';

// exercise: il container, con exercise.figli = [{ id, id_tipo_domanda, testo, opzioni_risposta, ... }]
// savedAnswers: oggetto { [idFiglio]: risposta }
// onChange: (idFiglio, valore) => void
// onSave: () => void  (salva l'intero gruppo in un'unica richiesta)
// rev: true in modalità revisione (sola lettura)
// correctAnswersMap: { [idFiglio]: string[] } — id delle opzioni corrette, per la revisione
export default function MultiQuestionPanel({ exercise, savedAnswers, onChange, onSave, rev = false, correctAnswersMap = {} }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {exercise.figli.map((figlio, idx) => (
        <div
          key={figlio.id}
          style={{
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-md)',
            padding: 16,
          }}
        >
          <div style={{ fontWeight: 600, marginBottom: 8 }}>
            {/* le sotto-domande ereditano di norma il titolo del padre: lo si ripete solo se diverso */}
            Domanda {idx + 1}{figlio.titolo && figlio.titolo !== exercise.titolo ? ` — ${figlio.titolo}` : ''}
          </div>

          {/* Testo della sotto-domanda per i tipi i cui pannelli mostrano solo le opzioni
              (per completamento e select il testo è già nel pannello, con il campo inserito) */}
          {[2, 3, 4].includes(figlio.id_tipo_domanda) && figlio.testo && (
            <div style={{ marginBottom: 8 }}>
              <MathText html={figlio.testo} />
            </div>
          )}

          {figlio.id_tipo_domanda === 2 && (
            <SingleChoicePanel
              exercise={figlio}
              selectedValue={savedAnswers[figlio.id]}
              onChange={(val) => onChange(figlio.id, val)}
              onSave={() => {}}
              rev={rev}
              correctAnswers={correctAnswersMap[figlio.id] || []}
            />
          )}

          {figlio.id_tipo_domanda === 3 && (
            <MultipleChoicePanel
              exercise={figlio}
              selectedValues={savedAnswers[figlio.id]}
              onChange={(val) => onChange(figlio.id, val)}
              onSave={() => {}}
              rev={rev}
              correctAnswers={correctAnswersMap[figlio.id] || []}
            />
          )}

          {figlio.id_tipo_domanda === 4 && (
            <OpenAnswerPanel
              exercise={figlio}
              value={savedAnswers[figlio.id]}
              onChange={(val) => onChange(figlio.id, val)}
              onSave={() => {}}
              rev={rev}
            />
          )}

          {figlio.id_tipo_domanda === 5 && (
            <CompletionPanel
              exercise={figlio}
              selectedAnswers={savedAnswers[figlio.id]}
              onChange={(val) => onChange(figlio.id, val)}
              onSave={() => {}}
              rev={rev}
              isCorrect={figlio.isCorrect ?? null}
            />
          )}

          {figlio.id_tipo_domanda === 7 && (
            <SelectChoicePanel
              exercise={figlio}
              selectedValue={savedAnswers[figlio.id]}
              onChange={(val) => onChange(figlio.id, val)}
              onSave={() => {}}
              rev={rev}
              isCorrect={figlio.isCorrect ?? null}
            />
          )}
        </div>
      ))}

      {!rev && (
        <button className="btn btn-primary" onClick={onSave} style={{ alignSelf: 'flex-start' }}>
          Salva risposte
        </button>
      )}
    </div>
  );
}

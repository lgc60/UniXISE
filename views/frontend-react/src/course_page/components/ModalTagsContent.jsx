import React, { useState, useEffect } from "react";


// componente interno per il contenuto dinamico del Modal.
export default function ModalTagsContent({ exam = false, max_esercizi_tot, availableTags, selectedTagsMap, onChange, triggerNotification }) {
  const handleToggleTag = (tagId) => {
    const nextMap = new Map(selectedTagsMap);
    if (nextMap.has(tagId)) {
      nextMap.delete(tagId);
    } else {
      nextMap.set(tagId, 1);
    }
    onChange(nextMap);
  };

  const handleDecrease = (tagId) => {
    const nextMap = new Map(selectedTagsMap);
    const currentQty = nextMap.get(tagId) || 1;
    if (currentQty > 1) {
      nextMap.set(tagId, currentQty - 1);
      onChange(nextMap);
    }
  };

  const handleIncrease = (tagId) => {
  const nextMap = new Map(selectedTagsMap);

  const currentQty = nextMap.get(tagId) || 1;

  const tag = availableTags.find(t => t.id === tagId);

  // LIMITAZIONE selezione esercizi: è possibile selezionare fino a massimo 5 esercizi per tag (se il tag ne ha meno, prendi il minore)
  const maxQty = Math.min(tag.q_esercizi, 5);

  if (currentQty < maxQty) {
    nextMap.set(tagId, currentQty + 1);
    onChange(nextMap);
  } else {
    triggerNotification(
      "Limite raggiunto",
      `Per questo tag sono disponibili al massimo ${maxQty} esercizi.`,
      "warning"
    );
  }
};

  return (
    <div>
      <p style={{ marginBottom: "16px" }}>
        Seleziona gli argomenti d'esame e specifica il numero di esercizi desiderato per ciascun tag.<br></br>
        <i>Puoi selezionare fino a {max_esercizi_tot} esercizi totali.</i>
      </p>

      {/* Contenitore Pillole Tag */}
      <div className="tags-container" id="modalTagsContainer" style={{ marginBottom: "20px" }}>
        {availableTags.map((tag) => {
          const isSelected = selectedTagsMap.has(tag.id);
          return (
            <span
              key={tag.id}
              className={`tag-pill ${isSelected ? "selected" : ""}`}
              onClick={() => handleToggleTag(tag.id)}
            >
              {tag.nome_tag}
            </span>
          );
        })}
      </div>

      {/* Configurazione Quantità */}
      <div className="modal-quantity-section">
        <h4 className="modal-quantity-title">Configura Quantità Esercizi</h4>
        <div className="modal-quantity-list" id="modalQuantityList">
          {selectedTagsMap.size === 0 ? (
            <div className="modal-empty-state">
              Nessun argomento selezionato. Clicca sui tag sopra per configurarli.
            </div>
          ) : (
            Array.from(selectedTagsMap.entries()).map(([tagId, qty]) => {
              const tagObj = availableTags.find((t) => t.id === tagId);
              const tagName = tagObj ? tagObj.nome_tag : tagId;
              return (
                <div key={tagId} className="modal-quantity-row">
                  <div className="modal-quantity-tag">{tagName}</div>
                  <div className="modal-counter-wrapper">
                    <button
                      className="modal-counter-btn decrease-qty-btn"
                      onClick={() => handleDecrease(tagId)}
                    >
                      -
                    </button>
                    <span className="modal-counter-value" id={`counter-${tagId}`}>
                      {qty}
                    </span>
                    <button
                      className="modal-counter-btn increase-qty-btn"
                      disabled={qty >= tagObj.q_esercizi}
                      onClick={() => handleIncrease(tagId)}
                    >
                      +
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
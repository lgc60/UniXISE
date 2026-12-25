import { useState } from "react";
import { LATEX_GROUPS } from "./latexSymbols";

// Tavolozza LaTeX. Non sa dove scrive: riceve le azioni dal chiamante.
//   onInsert(template, autoDollar) – simbolo o struttura scelta
//   onDollars(size)                – 1 = $…$, 2 = $$…$$
//   formulaSize                    – 1 o 2 se il cursore è già in una formula, altrimenti 0
export default function LatexPanel({ onInsert, onDollars, formulaSize = 0 }) {
  const [groupId, setGroupId] = useState(LATEX_GROUPS[0].id);
  const [search, setSearch] = useState("");
  const [autoDollar, setAutoDollar] = useState(true);

  const query = search.trim().toLowerCase();
  const group = LATEX_GROUPS.find(g => g.id === groupId);
  const items = query
    ? LATEX_GROUPS.flatMap(g => g.items).filter(([label, code, desc = ""]) =>
        label.toLowerCase().includes(query) || code.toLowerCase().includes(query) || desc.toLowerCase().includes(query))
    : group.items;

  // mantiene il focus (e la selezione) nel testo quando si preme un bottone
  const keepFocus = e => e.preventDefault();

  return (
    <div className="latex-panel">
      <div className="latex-panel-bar">
        <button type="button" className={`rte-btn latex-dollar ${formulaSize === 1 ? "active" : ""}`}
          aria-pressed={formulaSize === 1} onMouseDown={keepFocus} onClick={() => onDollars(1)}
          title="Formula in riga: aggiunge o toglie i $ attorno alla selezione">
          $ … $
        </button>
        <button type="button" className={`rte-btn latex-dollar ${formulaSize === 2 ? "active" : ""}`}
          aria-pressed={formulaSize === 2} onMouseDown={keepFocus} onClick={() => onDollars(2)}
          title="Formula centrata su una riga propria: aggiunge o toglie i $$">
          $$ … $$
        </button>
        <label className="form-check latex-auto" title="Fuori da una formula, i simboli vengono inseriti già tra $">
          <input type="checkbox" className="form-check-input" checked={autoDollar}
            onChange={e => setAutoDollar(e.target.checked)} />
          $ automatici
        </label>
        <input className="form-input latex-search" type="search" value={search} data-latex-ignore
          onChange={e => setSearch(e.target.value)} placeholder="Cerca simbolo…" aria-label="Cerca simbolo LaTeX" />
      </div>

      {!query && (
        <div className="latex-tabs">
          {LATEX_GROUPS.map(g => (
            <button key={g.id} type="button" className={`latex-tab ${g.id === groupId ? "active" : ""}`}
              aria-pressed={g.id === groupId} onMouseDown={keepFocus} onClick={() => setGroupId(g.id)}>
              {g.label}
            </button>
          ))}
        </div>
      )}

      <div className={`latex-grid ${query || group.wide ? "wide" : ""}`}>
        {items.map(([label, code, desc]) => {
          const shown = code.replaceAll("§", "…").trim();
          return (
            <button key={code} type="button" className="latex-symbol" onMouseDown={keepFocus}
              onClick={() => onInsert(code, autoDollar)}
              title={desc ? `${desc} — ${shown}` : shown} aria-label={desc || shown}>
              {label}
            </button>
          );
        })}
        {!items.length && <span className="latex-empty">Nessun simbolo trovato.</span>}
      </div>
    </div>
  );
}

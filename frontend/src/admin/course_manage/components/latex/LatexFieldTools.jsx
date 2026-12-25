import { useRef, useState } from "react";
import LatexPanel from "./LatexPanel";
import MathText from "../MathText.jsx";
import { formulaAt, insertTemplate, toggleDollars } from "./latexEdit";

const isTextField = el =>
  (el.tagName === "TEXTAREA" || (el.tagName === "INPUT" && el.type === "text")) && !("latexIgnore" in el.dataset);

// Applica la modifica come se fosse digitata: React riceve l'evento input e Ctrl+Z funziona.
function applyToField(el, { changes, start, end }) {
  const from = changes[0].from;
  const to = changes[changes.length - 1].to;
  let text = "";
  let pos = from;
  for (const c of changes) {
    text += el.value.slice(pos, c.from) + c.text;
    pos = c.to;
  }
  el.focus();
  el.setSelectionRange(from, to);
  document.execCommand(text ? "insertText" : "delete", false, text);
  el.setSelectionRange(start, end);
}

/** Aggiunge la tavolozza LaTeX ai campi di testo contenuti (scrive nell'ultimo usato). */
export default function LatexFieldTools({ children }) {
  const fieldRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [state, setState] = useState({ value: "", formulaSize: 0, hasField: false });

  function sync(e) {
    if (!isTextField(e.target)) return;
    const el = e.target;
    fieldRef.current = el;
    setState({
      value: el.value,
      formulaSize: formulaAt(el.value, el.selectionStart)?.size || 0,
      hasField: true,
    });
  }

  function apply(action) {
    const el = fieldRef.current;
    if (!el?.isConnected) { setState({ value: "", formulaSize: 0, hasField: false }); return; }
    applyToField(el, action(el.value, el.selectionStart, el.selectionEnd));
    sync({ target: el });
  }

  return (
    <div onFocus={sync} onSelect={sync} onInput={sync}>
      <button type="button" className={`rte-btn latex-toggle ${open ? "active" : ""}`} aria-expanded={open}
        onMouseDown={e => e.preventDefault()} onClick={() => setOpen(o => !o)}>
        ∑ LaTeX
      </button>
      {open && (
        <div className="latex-field-box">
          <LatexPanel
            formulaSize={state.formulaSize}
            onInsert={(template, auto) => apply((t, a, b) => insertTemplate(t, a, b, template, auto))}
            onDollars={size => apply((t, a, b) => toggleDollars(t, a, b, size))}
          />
          <div className="latex-field-preview">
            {!state.hasField
              ? "Clicca nel campo in cui vuoi scrivere, poi scegli un simbolo."
              : state.value.includes("$") ? <MathText html={state.value} /> : "Qui vedrai l'anteprima della formula."}
          </div>
        </div>
      )}
      {children}
    </div>
  );
}

// Modifiche LaTeX su un testo semplice, usate sia dall'editor che dai campi di input.
// Ogni funzione riceve testo e selezione [a, b] e restituisce
// { changes: [{ from, to, text }], start, end }: modifiche in ordine di posizione
// (coordinate del testo originale) e selezione finale (coordinate del testo nuovo).

// Formule del testo: { start, end, size } con size = 1 per $…$ e 2 per $$…$$.
// end è null se la formula non è chiusa.
function scan(text) {
  const formulas = [];
  let open = null;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "\\") { i++; continue; }
    if (text[i] !== "$") continue;
    if (!open) {
      const size = text[i + 1] === "$" ? 2 : 1;
      open = { start: i, end: null, size };
      i += size - 1;
    } else if (open.size === 1 || text[i + 1] === "$") {
      i += open.size - 1;
      formulas.push({ ...open, end: i + 1 });
      open = null;
    }
  }
  if (open) formulas.push(open);
  return formulas;
}

/** Formula che contiene la posizione pos (delimitatori esclusi), oppure null. */
export function formulaAt(text, pos) {
  // formula appena creata e ancora vuota: $|$ oppure $$|$$
  for (const size of [2, 1]) {
    const mark = "$".repeat(size);
    const start = pos - size;
    if (start < 0 || text.slice(start, pos) !== mark || text.slice(pos, pos + size) !== mark) continue;
    if (scan(text.slice(0, start)).every(f => f.end !== null)) return { start, end: pos + size, size };
  }
  return scan(text).find(f =>
    pos >= f.start + f.size && (f.end === null || pos <= f.end - f.size)
  ) || null;
}

// Adatta la selezione: se è una formula intera ne prende il contenuto; se taglia
// una formula a metà usa solo il cursore, per non spezzare i delimitatori.
function normalize(text, a, b) {
  const whole = a < b && scan(text).find(f => f.start === a && f.end === b);
  if (whole) return { a: a + whole.size, b: b - whole.size, formula: whole };
  const formula = formulaAt(text, a);
  if (a < b && scan(text.slice(a, b)).length) return { a: b, b, formula: formulaAt(text, b) };
  return { a, b, formula };
}

/** Inserisce un simbolo o una struttura; fuori da una formula aggiunge i $ se autoDollar. */
export function insertTemplate(text, selA, selB, template, autoDollar = true) {
  const { a, b, formula } = normalize(text, selA, selB);
  const mark = autoDollar && !formula ? "$" : "";
  const [first, ...slots] = template.split("§");

  // simbolo semplice: sostituisce la selezione; lo spazio separa \alpha da una lettera successiva
  if (!slots.length) {
    const symbol = /\\[a-zA-Z]+$/.test(first) ? first + " " : first;
    const pos = a + mark.length + symbol.length;
    return { changes: [{ from: a, to: b, text: mark + symbol + mark }], start: pos, end: pos };
  }

  const before = mark + first;
  const after = slots.join("") + mark;
  if (a === b) {
    const pos = a + before.length;
    return { changes: [{ from: a, to: b, text: before + after }], start: pos, end: pos };
  }

  const next = slots.length > 1 ? slots[0].length : after.length;
  const pos = b + before.length + next;
  return {
    changes: [{ from: a, to: a, text: before }, { from: b, to: b, text: after }],
    start: pos, end: pos,
  };
}

/** Bottoni $…$ (size 1) e $$…$$ (size 2): aggiunge, cambia o toglie i delimitatori. */
export function toggleDollars(text, selA, selB, size) {
  const { a, b, formula } = normalize(text, selA, selB);
  const mark = "$".repeat(size);

  if (formula && formula.end === null) {
    // formula non chiusa: la chiude
    const close = "$".repeat(formula.size);
    const pos = b + close.length;
    return { changes: [{ from: b, to: b, text: close }], start: pos, end: pos };
  }

  if (formula) {
    const text_ = formula.size === size ? "" : mark;
    const shift = text_.length - formula.size;
    return {
      changes: [
        { from: formula.start, to: formula.start + formula.size, text: text_ },
        { from: formula.end - formula.size, to: formula.end, text: text_ },
      ],
      start: a + shift, end: b + shift,
    };
  }

  const changes = a === b
    ? [{ from: a, to: a, text: mark + mark }]
    : [{ from: a, to: a, text: mark }, { from: b, to: b, text: mark }];
  return { changes, start: a + size, end: b + size };
}

import { useCallback, useEffect, useRef, useState } from "react";
import { EditorContent, useEditor, useEditorState, Node, mergeAttributes } from "@tiptap/react";
import { TextSelection } from "@tiptap/pm/state";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Highlight from "@tiptap/extension-highlight";
import TextAlign from "@tiptap/extension-text-align";
import Subscript from "@tiptap/extension-subscript";
import Superscript from "@tiptap/extension-superscript";
import Placeholder from "@tiptap/extension-placeholder";
import CharacterCount from "@tiptap/extension-character-count";
import { TextStyleKit } from "@tiptap/extension-text-style";
import { TableKit } from "@tiptap/extension-table";
import ImagePickerModal from "./ImagePickerModal";
import MathText from "./MathText.jsx";
import LatexPanel from "./latex/LatexPanel";
import { formulaAt, insertTemplate, toggleDollars } from "./latex/latexEdit";

// ─────────────────────────────────────────────────────────────────────────────
// Immagine dell'esercizio. Nel testo salvato resta il riferimento alla libreria
// del corso, <img src="image:ID">; nell'editor viene mostrata l'immagine reale,
// risolta dallo script globale (window.Nexus.Images, /js/global.js).
// Nodo inline: le immagini restano dentro il paragrafo in cui sono inserite.
// ─────────────────────────────────────────────────────────────────────────────
const ExerciseImage = Node.create({
  name: "exerciseImage",
  group: "inline",
  inline: true,
  atom: true,
  draggable: true,
  selectable: true,

  addAttributes() {
    return {
      src: { default: null },
      alt: { default: null },
    };
  },

  parseHTML() {
    return [{ tag: "img[src]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["img", mergeAttributes(HTMLAttributes)];
  },

  addNodeView() {
    return ({ node }) => {
      const img = document.createElement("img");
      img.className = "exercise-image";

      const render = (n) => {
        const src = n.attrs.src || "";
        const match = /^image:(\d+)$/.exec(src);
        if (!match) { img.src = src; img.alt = n.attrs.alt || ""; return; }

        const id = Number(match[1]);
        const images = window.Nexus?.Images;
        img.alt = n.attrs.alt || `Immagine #${id}`;
        img.title = `Immagine #${id} — ${src}`;
        if (!images) return;
        const show = () => { const url = images.url(id); img.src = url || images.placeholder; };
        if (images.url(id) !== undefined) show();
        else images.ensure([id]).then(show);
      };

      render(node);
      return {
        dom: img,
        update: (updated) => {
          if (updated.type.name !== "exerciseImage") return false;
          render(updated);
          return true;
        },
      };
    };
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// Configurazione
// ─────────────────────────────────────────────────────────────────────────────
const MAX_CHARACTERS = 5000;

// Colori leggibili sia sul tema scuro che su quello chiaro
const TEXT_COLORS = [
  ["Rosso", "#ef4444"], ["Arancione", "#ea7317"], ["Verde", "#16a34a"],
  ["Azzurro", "#0891b2"], ["Blu", "#3b82f6"], ["Viola", "#8b5cf6"], ["Grigio", "#7c8798"],
];
const HIGHLIGHT_COLORS = [
  ["Giallo", "#fde047"], ["Verde", "#86efac"], ["Azzurro", "#93c5fd"], ["Rosa", "#f9a8d4"], ["Arancione", "#fdba74"],
];
const FONT_SIZES = [["", "Normale"], ["0.8em", "Piccolo"], ["1.25em", "Grande"], ["1.5em", "Molto grande"]];

const EXTENSIONS = [
  StarterKit.configure({
    heading: { levels: [1, 2, 3, 4] },
    link: false, // usiamo l'estensione Link configurata sotto, con più opzioni
  }),
  Link.configure({
    openOnClick: false,
    autolink: true,
    linkOnPaste: true,
    HTMLAttributes: { rel: "noopener noreferrer", target: "_blank" },
  }),
  Highlight.configure({ multicolor: true }),
  TextAlign.configure({ types: ["heading", "paragraph"] }),
  TextStyleKit.configure({ fontFamily: false, lineHeight: false }),
  TableKit.configure({ table: { resizable: false } }),
  Subscript,
  Superscript,
  // senza limite rigido: l'editor taglierebbe i testi già salvati più lunghi
  CharacterCount,
  ExerciseImage,
];

// Nei testi importati il colore è spesso su <strong>, <em> o <u>; l'editor lo
// riconosce solo sugli <span>: lo sposta lì, altrimenti andrebbe perso.
function prepareHtml(html) {
  if (!html) return "<p></p>";
  if (!/<(strong|b|em|i|u)\b[^>]*style=/i.test(html)) return html;
  const doc = new DOMParser().parseFromString(html, "text/html");
  doc.querySelectorAll("strong[style], b[style], em[style], i[style], u[style]").forEach(el => {
    const { color, backgroundColor } = el.style;
    if (!color && !backgroundColor) return;
    const span = doc.createElement("span");
    span.style.color = color;
    span.style.backgroundColor = backgroundColor;
    span.append(...el.childNodes);
    el.removeAttribute("style");
    el.append(span);
  });
  return doc.body.innerHTML;
}

// Il browser riscrive i colori salvati come rgb(…): li riporta al formato della tavolozza
function toHex(color) {
  const rgb = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(color || "");
  return rgb ? "#" + rgb.slice(1).map(n => Number(n).toString(16).padStart(2, "0")).join("") : color || null;
}

// Testo del blocco in cui si trova il cursore, con posizioni allineate al documento
// (ogni nodo inline non testuale, come un'immagine, vale un carattere).
function currentBlock(state) {
  const { $from, $to, from, to } = state.selection;
  const same = $from.sameParent($to);
  const $pos = same ? $from : $to; // selezione su più blocchi: si usa solo la fine
  if (!$pos.parent.isTextblock) return null;
  const base = $pos.start();
  return {
    base,
    text: $pos.parent.textBetween(0, $pos.parent.content.size, undefined, "\ufffc"),
    a: (same ? from : to) - base,
    b: to - base,
  };
}

// Stato della barra: ricalcolato a ogni transazione, quindi anche quando
// cambia solo la selezione (useEditor da solo non ridisegna il componente).
function toolbarState({ editor }) {
  if (!editor) return null;
  const align = ["center", "right", "justify"].find(v => editor.isActive({ textAlign: v })) || "left";
  const block = currentBlock(editor.state);
  const formula = block && formulaAt(block.text, block.a);
  const textStyle = editor.getAttributes("textStyle");
  return {
    bold: editor.isActive("bold"),
    italic: editor.isActive("italic"),
    underline: editor.isActive("underline"),
    strike: editor.isActive("strike"),
    code: editor.isActive("code"),
    superscript: editor.isActive("superscript"),
    subscript: editor.isActive("subscript"),
    link: editor.isActive("link"),
    highlight: editor.isActive("highlight"),
    highlightColor: toHex(editor.getAttributes("highlight").color),
    color: toHex(textStyle.color),
    fontSize: textStyle.fontSize || "",
    heading: [1, 2, 3, 4].find(level => editor.isActive("heading", { level })) || 0,
    bulletList: editor.isActive("bulletList"),
    orderedList: editor.isActive("orderedList"),
    blockquote: editor.isActive("blockquote"),
    codeBlock: editor.isActive("codeBlock"),
    table: editor.isActive("table"),
    image: editor.isActive("exerciseImage"),
    align,
    canIndent: editor.can().sinkListItem("listItem"),
    canOutdent: editor.can().liftListItem("listItem"),
    canUndo: editor.can().undo(),
    canRedo: editor.can().redo(),
    formulaSize: formula ? formula.size : 0,
    chars: editor.storage.characterCount.characters(),
    words: editor.storage.characterCount.words(),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Elementi della toolbar
// ─────────────────────────────────────────────────────────────────────────────
const Icon = ({ name }) => <span className="material-symbols-outlined">{name}</span>;

function ToolbarButton({ command, active, disabled, children, title, className = "" }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={active === undefined ? undefined : !!active}
      disabled={disabled}
      onMouseDown={e => e.preventDefault()} // non toglie il focus (e la selezione) al testo
      onClick={command}
      className={`rte-btn ${active ? "active" : ""} ${className}`}
    >
      {children}
    </button>
  );
}

const ToolbarDivider = () => <span className="rte-divider" />;

/** Bottone con tavolozza di colori. onPick(null) rimuove il colore. */
function ColorButton({ title, colors, current, active, onPick, children }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const close = e => { if (!ref.current?.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const pick = color => { setOpen(false); onPick(color); };

  return (
    <span className="rte-color" ref={ref}>
      <ToolbarButton title={title} active={active} command={() => setOpen(o => !o)}>
        {children}
        <span className="rte-color-bar" style={{ background: current || "transparent" }} />
      </ToolbarButton>
      {open && (
        <span className="rte-popover">
          {colors.map(([name, color]) => (
            <button key={color} type="button" title={name} aria-label={name}
              className={`rte-swatch ${current === color ? "active" : ""}`} style={{ background: color }}
              onMouseDown={e => e.preventDefault()} onClick={() => pick(color)} />
          ))}
          <button type="button" title="Nessun colore" aria-label="Nessun colore" className="rte-swatch none"
            onMouseDown={e => e.preventDefault()} onClick={() => pick(null)}>
            <Icon name="format_color_reset" />
          </button>
        </span>
      )}
    </span>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Editor
// ─────────────────────────────────────────────────────────────────────────────
export default function RichTextEditor({
  value = "",
  onChange,
  placeholder = "Scrivi il testo dell'esercizio...",
  maxCharacters = MAX_CHARACTERS, // soglia di avviso
  materiaId = null, // se indicato, abilita l'inserimento di immagini dalla libreria del corso
}) {
  const [imagePickerOpen, setImagePickerOpen] = useState(false);
  const [latexOpen, setLatexOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewHtml, setPreviewHtml] = useState("");

  const editor = useEditor({
    extensions: [...EXTENSIONS, Placeholder.configure({ placeholder })],
    content: prepareHtml(value),
    onUpdate: ({ editor }) => {
      onChange?.(editor.getHTML());
    },
    editorProps: {
      attributes: { class: "rich-text-editor-content" },
    },
  });

  const state = useEditorState({ editor, selector: toolbarState });

  // Sincronizza il contenuto quando arriva dall'esterno (es. caricamento di un
  // esercizio da modificare), solo se il valore è realmente diverso, per non
  // interrompere la digitazione o resettare la history di undo/redo.
  // emitUpdate: false → aprire un esercizio non ne riscrive il testo.
  useEffect(() => {
    if (!editor) return;
    const newValue = value || "<p></p>";
    if (editor.getHTML() !== newValue) {
      editor.commands.setContent(prepareHtml(newValue), { emitUpdate: false });
    }
  }, [editor, value]);

  // Anteprima: aggiornata poco dopo l'ultima modifica, per non ricomporre le formule a ogni tasto
  useEffect(() => {
    if (!previewOpen) return;
    const timer = setTimeout(() => setPreviewHtml(value), 300);
    return () => clearTimeout(timer);
  }, [previewOpen, value]);

  const setLink = useCallback(() => {
    if (!editor) return;
    const previousUrl = editor.getAttributes("link").href;
    const url = window.prompt("Inserisci l'URL del link:", previousUrl || "https://");

    // Annullato dal popup
    if (url === null) return;

    // Campo vuoto: rimuove il link
    if (url.trim() === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }

    editor.chain().focus().extendMarkRange("link").setLink({ href: url.trim() }).run();
  }, [editor]);

  if (!editor || !state) {
    return null;
  }

  // esegue un comando sull'editor riportandoci il focus
  const cmd = build => () => build(editor.chain().focus()).run();

  // applica una modifica calcolata sul testo del blocco corrente (vedi latexEdit.js)
  function applyLatex(action) {
    const block = currentBlock(editor.state);
    if (!block) return;
    const { base, text, a, b } = block;
    const { changes, start, end } = action(text, a, b);
    const { tr } = editor.state;
    for (const c of [...changes].reverse()) tr.insertText(c.text, base + c.from, base + c.to);
    tr.setSelection(TextSelection.create(tr.doc, base + start, base + end)).scrollIntoView();
    editor.view.dispatch(tr);
    editor.view.focus();
  }

  const overLimit = maxCharacters && state.chars > maxCharacters;

  return (
    <div className="rich-text-editor">
      <div className="rte-toolbar">
        <select
          className="rte-select"
          title="Tipo di paragrafo"
          value={state.heading}
          onChange={e => {
            const level = Number(e.target.value);
            cmd(c => level ? c.setHeading({ level }) : c.setParagraph())();
          }}
        >
          <option value={0}>Paragrafo</option>
          <option value={1}>Titolo 1</option>
          <option value={2}>Titolo 2</option>
          <option value={3}>Titolo 3</option>
          <option value={4}>Titolo 4</option>
        </select>

        <select
          className="rte-select"
          title="Dimensione del testo"
          value={state.fontSize}
          onChange={e => {
            const size = e.target.value;
            cmd(c => size ? c.setFontSize(size) : c.unsetFontSize())();
          }}
        >
          {FONT_SIZES.map(([size, label]) => <option key={size} value={size}>{label}</option>)}
          {!FONT_SIZES.some(([size]) => size === state.fontSize) && (
            <option value={state.fontSize}>{state.fontSize}</option>
          )}
        </select>

        <ToolbarDivider />

        <ToolbarButton active={state.bold} command={cmd(c => c.toggleBold())} title="Grassetto (Ctrl+B)"><Icon name="format_bold" /></ToolbarButton>
        <ToolbarButton active={state.italic} command={cmd(c => c.toggleItalic())} title="Corsivo (Ctrl+I)"><Icon name="format_italic" /></ToolbarButton>
        <ToolbarButton active={state.underline} command={cmd(c => c.toggleUnderline())} title="Sottolineato (Ctrl+U)"><Icon name="format_underlined" /></ToolbarButton>
        <ToolbarButton active={state.strike} command={cmd(c => c.toggleStrike())} title="Barrato"><Icon name="strikethrough_s" /></ToolbarButton>

        <ColorButton title="Colore del testo" colors={TEXT_COLORS} current={state.color} active={!!state.color}
          onPick={color => cmd(c => color ? c.setColor(color) : c.unsetColor())()}>
          <Icon name="format_color_text" />
        </ColorButton>
        <ColorButton title="Evidenzia" colors={HIGHLIGHT_COLORS} active={state.highlight}
          current={state.highlight ? state.highlightColor || "#fde047" : null}
          onPick={color => cmd(c => color ? c.setHighlight({ color }) : c.unsetHighlight())()}>
          <Icon name="ink_highlighter" />
        </ColorButton>

        <ToolbarButton active={state.superscript} command={cmd(c => c.unsetSubscript().toggleSuperscript())} title="Apice"><Icon name="superscript" /></ToolbarButton>
        <ToolbarButton active={state.subscript} command={cmd(c => c.unsetSuperscript().toggleSubscript())} title="Pedice"><Icon name="subscript" /></ToolbarButton>
        <ToolbarButton active={state.code} command={cmd(c => c.toggleCode())} title="Codice in riga"><Icon name="code" /></ToolbarButton>

        <ToolbarDivider />

        <ToolbarButton active={state.align === "left"} command={cmd(c => c.unsetTextAlign())} title="Allinea a sinistra"><Icon name="format_align_left" /></ToolbarButton>
        <ToolbarButton active={state.align === "center"} command={cmd(c => c.setTextAlign("center"))} title="Allinea al centro"><Icon name="format_align_center" /></ToolbarButton>
        <ToolbarButton active={state.align === "right"} command={cmd(c => c.setTextAlign("right"))} title="Allinea a destra"><Icon name="format_align_right" /></ToolbarButton>
        <ToolbarButton active={state.align === "justify"} command={cmd(c => c.setTextAlign("justify"))} title="Giustifica"><Icon name="format_align_justify" /></ToolbarButton>

        <ToolbarDivider />

        <ToolbarButton active={state.bulletList} command={cmd(c => c.toggleBulletList())} title="Elenco puntato"><Icon name="format_list_bulleted" /></ToolbarButton>
        <ToolbarButton active={state.orderedList} command={cmd(c => c.toggleOrderedList())} title="Elenco numerato"><Icon name="format_list_numbered" /></ToolbarButton>
        <ToolbarButton disabled={!state.canOutdent} command={cmd(c => c.liftListItem("listItem"))} title="Riduci livello dell'elenco (Shift+Tab)"><Icon name="format_indent_decrease" /></ToolbarButton>
        <ToolbarButton disabled={!state.canIndent} command={cmd(c => c.sinkListItem("listItem"))} title="Aumenta livello dell'elenco (Tab)"><Icon name="format_indent_increase" /></ToolbarButton>
        <ToolbarButton active={state.blockquote} command={cmd(c => c.toggleBlockquote())} title="Citazione"><Icon name="format_quote" /></ToolbarButton>
        <ToolbarButton active={state.codeBlock} command={cmd(c => c.toggleCodeBlock())} title="Blocco di codice"><Icon name="code_blocks" /></ToolbarButton>
        <ToolbarButton active={state.table} disabled={state.table} title="Inserisci tabella"
          command={cmd(c => c.insertTable({ rows: 3, cols: 3, withHeaderRow: true }))}><Icon name="table" /></ToolbarButton>
        <ToolbarButton command={cmd(c => c.setHorizontalRule())} title="Linea orizzontale"><Icon name="horizontal_rule" /></ToolbarButton>

        <ToolbarDivider />

        <ToolbarButton active={state.link} command={setLink} title="Inserisci o modifica link"><Icon name="link" /></ToolbarButton>
        {state.link && (
          <ToolbarButton command={cmd(c => c.extendMarkRange("link").unsetLink())} title="Rimuovi link"><Icon name="link_off" /></ToolbarButton>
        )}
        {materiaId && (
          <ToolbarButton active={state.image} command={() => setImagePickerOpen(true)} title="Inserisci immagine dalla libreria del corso"><Icon name="image" /></ToolbarButton>
        )}

        <ToolbarDivider />

        <ToolbarButton command={cmd(c => c.unsetAllMarks().clearNodes())} title="Rimuovi formattazione"><Icon name="format_clear" /></ToolbarButton>
        <ToolbarButton disabled={!state.canUndo} command={cmd(c => c.undo())} title="Annulla (Ctrl+Z)"><Icon name="undo" /></ToolbarButton>
        <ToolbarButton disabled={!state.canRedo} command={cmd(c => c.redo())} title="Ripristina (Ctrl+Y)"><Icon name="redo" /></ToolbarButton>

        <ToolbarDivider />

        <ToolbarButton active={latexOpen} command={() => setLatexOpen(o => !o)} title="Simboli e formule LaTeX">∑ LaTeX</ToolbarButton>
        <ToolbarButton active={previewOpen} command={() => setPreviewOpen(o => !o)} title="Mostra il testo come lo vedrà lo studente"><Icon name="visibility" /> Anteprima</ToolbarButton>
      </div>

      {state.table && (
        <div className="rte-toolbar rte-toolbar-table">
          <span className="rte-toolbar-label">Tabella</span>
          <ToolbarButton command={cmd(c => c.addRowAfter())} title="Aggiungi una riga sotto">+ Riga</ToolbarButton>
          <ToolbarButton command={cmd(c => c.addColumnAfter())} title="Aggiungi una colonna a destra">+ Colonna</ToolbarButton>
          <ToolbarButton command={cmd(c => c.deleteRow())} title="Elimina la riga corrente">− Riga</ToolbarButton>
          <ToolbarButton command={cmd(c => c.deleteColumn())} title="Elimina la colonna corrente">− Colonna</ToolbarButton>
          <ToolbarButton command={cmd(c => c.toggleHeaderRow())} title="Attiva o disattiva la riga di intestazione">Intestazione</ToolbarButton>
          <ToolbarButton className="danger" command={cmd(c => c.deleteTable())} title="Elimina la tabella">Elimina</ToolbarButton>
        </div>
      )}

      {latexOpen && (
        <LatexPanel
          formulaSize={state.formulaSize}
          onInsert={(template, auto) => applyLatex((t, a, b) => insertTemplate(t, a, b, template, auto))}
          onDollars={size => applyLatex((t, a, b) => toggleDollars(t, a, b, size))}
        />
      )}

      <EditorContent editor={editor} />

      {previewOpen && (
        <div className="rte-preview">
          <div className="rte-preview-title">Anteprima</div>
          <MathText html={previewHtml} />
        </div>
      )}

      {/* Footer: conteggio caratteri/parole */}
      <div className={`rte-footer ${overLimit ? "over" : ""}`}>
        {overLimit && <span>Testo molto lungo</span>}
        <span>{state.words} {state.words === 1 ? "parola" : "parole"}</span>
        <span>{state.chars}{maxCharacters ? ` / ${maxCharacters}` : ""} caratteri</span>
      </div>

      {/* Selettore immagini: inserisce <img src="image:ID"> nella posizione del cursore */}
      {imagePickerOpen && (
        <ImagePickerModal
          materiaId={materiaId}
          onClose={() => setImagePickerOpen(false)}
          onSelect={img => {
            setImagePickerOpen(false);
            editor.chain().focus().insertContent({ type: "exerciseImage", attrs: { src: `image:${img.id}` } }).run();
          }}
        />
      )}
    </div>
  );
}

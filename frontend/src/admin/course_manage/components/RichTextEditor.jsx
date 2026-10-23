import React, { useCallback, useState } from "react";
import { EditorContent, useEditor, Node, mergeAttributes } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";
import Highlight from "@tiptap/extension-highlight";
import TextAlign from "@tiptap/extension-text-align";
import Subscript from "@tiptap/extension-subscript";
import Superscript from "@tiptap/extension-superscript";
import Placeholder from "@tiptap/extension-placeholder";
import CharacterCount from "@tiptap/extension-character-count";
import ImagePickerModal from "./ImagePickerModal";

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
// Pulsante toolbar
// ─────────────────────────────────────────────────────────────────────────────
function ToolbarButton({ command, active, disabled, children, title }) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onMouseDown={e => {
        e.preventDefault();
        if (!disabled) command();
      }}
      className="btn btn-secondary"
      style={{
        minWidth: 34,
        padding: "6px 9px",
        fontWeight: active ? 800 : 500,
        background: active ? "var(--primary-light)" : undefined,
        borderColor: active ? "var(--primary)" : undefined,
        opacity: disabled ? .45 : 1,
        cursor: disabled ? "not-allowed" : "pointer",
      }}
    >
      {children}
    </button>
  );
}

function ToolbarDivider() {
  return <span style={{ width: 1, height: 24, background: "var(--border-color)", margin: "0 3px" }} />;
}

const MAX_CHARACTERS = 5000;

export default function RichTextEditor({
  value = "",
  onChange,
  placeholder = "Scrivi il testo dell'esercizio...",
  maxCharacters = MAX_CHARACTERS,
  materiaId = null, // se indicato, abilita l'inserimento di immagini dalla libreria del corso
}) {
  const [imagePickerOpen, setImagePickerOpen] = useState(false);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: false, // usiamo l'estensione Link configurata sotto, con più opzioni
      }),
      Underline,
      Link.configure({
        openOnClick: false,
        autolink: true,
        linkOnPaste: true,
        HTMLAttributes: { rel: "noopener noreferrer", target: "_blank" },
      }),
      Highlight.configure({ multicolor: false }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Subscript,
      Superscript,
      Placeholder.configure({ placeholder }),
      CharacterCount.configure({ limit: maxCharacters }),
      ExerciseImage,
    ],

    content: value || "<p></p>",

    onUpdate: ({ editor }) => {
      onChange?.(editor.getHTML());
    },

    editorProps: {
      attributes: {
        class: "rich-text-editor-content",
        style: `
          min-height: 140px;
          padding: 12px;
          outline: none;
          border: none;
          color: var(--text-primary);
          background: var(--bg-primary);
          font-family: inherit;
          font-size: 0.95rem;
          line-height: 1.5;
          overflow-y: auto;
          box-sizing: border-box;
        `,
      },
    },
  });

  // Sincronizza il contenuto quando arriva dall'esterno (es. caricamento di un
  // esercizio da modificare), solo se il valore è realmente diverso, per non
  // interrompere la digitazione o resettare la history di undo/redo.
  React.useEffect(() => {
    if (!editor) return;
    const newValue = value || "<p></p>";
    if (editor.getHTML() !== newValue) {
      editor.commands.setContent(newValue, false);
    }
  }, [editor, value]);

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

  if (!editor) {
    return null;
  }

  const run = command => command();
  const chars = editor.storage.characterCount.characters();
  const words = editor.storage.characterCount.words();
  const overLimit = maxCharacters && chars > maxCharacters;

  return (
    <div
      className="rich-text-editor"
      style={{
        border: "1px solid var(--border-color)",
        borderRadius: "var(--radius-md)",
        overflow: "hidden",
        background: "var(--bg-primary)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 6,
          flexWrap: "wrap",
          padding: 8,
          borderBottom: "1px solid var(--border-color)",
          background: "var(--bg-secondary)",
        }}
      >
        <ToolbarButton
          active={editor.isActive("bold")}
          command={() => run(() => editor.chain().focus().toggleBold().run())}
          title="Grassetto (Ctrl+B)"
        >
          <strong>B</strong>
        </ToolbarButton>

        <ToolbarButton
          active={editor.isActive("italic")}
          command={() => run(() => editor.chain().focus().toggleItalic().run())}
          title="Corsivo (Ctrl+I)"
        >
          <em>I</em>
        </ToolbarButton>

        <ToolbarButton
          active={editor.isActive("underline")}
          command={() => run(() => editor.chain().focus().toggleUnderline().run())}
          title="Sottolineato (Ctrl+U)"
        >
          <u>U</u>
        </ToolbarButton>

        <ToolbarButton
          active={editor.isActive("strike")}
          command={() => run(() => editor.chain().focus().toggleStrike().run())}
          title="Barrato"
        >
          <s>S</s>
        </ToolbarButton>

        <ToolbarButton
          active={editor.isActive("highlight")}
          command={() => run(() => editor.chain().focus().toggleHighlight().run())}
          title="Evidenzia"
        >
          <span style={{ background: "#fde047", color: "#111", padding: "0 3px", borderRadius: 2 }}>H</span>
        </ToolbarButton>

        <ToolbarButton
          active={editor.isActive("code")}
          command={() => run(() => editor.chain().focus().toggleCode().run())}
          title="Codice inline"
        >
          <span style={{ fontFamily: "monospace" }}>{"</>"}</span>
        </ToolbarButton>

        <ToolbarDivider />

        <ToolbarButton
          active={editor.isActive("heading", { level: 1 })}
          command={() => run(() => editor.chain().focus().toggleHeading({ level: 1 }).run())}
          title="Titolo 1"
        >
          H1
        </ToolbarButton>

        <ToolbarButton
          active={editor.isActive("heading", { level: 2 })}
          command={() => run(() => editor.chain().focus().toggleHeading({ level: 2 }).run())}
          title="Titolo 2"
        >
          H2
        </ToolbarButton>

        <ToolbarButton
          active={editor.isActive("heading", { level: 3 })}
          command={() => run(() => editor.chain().focus().toggleHeading({ level: 3 }).run())}
          title="Titolo 3"
        >
          H3
        </ToolbarButton>

        <ToolbarDivider />

        <ToolbarButton
          active={editor.isActive("bulletList")}
          command={() => run(() => editor.chain().focus().toggleBulletList().run())}
          title="Elenco puntato"
        >
          ••
        </ToolbarButton>

        <ToolbarButton
          active={editor.isActive("orderedList")}
          command={() => run(() => editor.chain().focus().toggleOrderedList().run())}
          title="Elenco numerato"
        >
          1.
        </ToolbarButton>

        <ToolbarButton
          active={editor.isActive("blockquote")}
          command={() => run(() => editor.chain().focus().toggleBlockquote().run())}
          title="Citazione"
        >
          ❝
        </ToolbarButton>

        <ToolbarButton
          active={editor.isActive("codeBlock")}
          command={() => run(() => editor.chain().focus().toggleCodeBlock().run())}
          title="Blocco di codice"
        >
          {"{ }"}
        </ToolbarButton>

        <ToolbarButton
          command={() => run(() => editor.chain().focus().setHorizontalRule().run())}
          title="Linea orizzontale"
        >
          ―
        </ToolbarButton>

        <ToolbarDivider />

        <ToolbarButton
          active={editor.isActive({ textAlign: "left" })}
          command={() => run(() => editor.chain().focus().setTextAlign("left").run())}
          title="Allinea a sinistra"
        >
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>format_align_left</span>
        </ToolbarButton>

        <ToolbarButton
          active={editor.isActive({ textAlign: "center" })}
          command={() => run(() => editor.chain().focus().setTextAlign("center").run())}
          title="Allinea al centro"
        >
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>format_align_center</span>
        </ToolbarButton>

        <ToolbarButton
          active={editor.isActive({ textAlign: "right" })}
          command={() => run(() => editor.chain().focus().setTextAlign("right").run())}
          title="Allinea a destra"
        >
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>format_align_right</span>
        </ToolbarButton>

        <ToolbarDivider />

        <ToolbarButton
          active={editor.isActive("superscript")}
          command={() => run(() => editor.chain().focus().toggleSuperscript().run())}
          title="Apice"
        >
          x²
        </ToolbarButton>

        <ToolbarButton
          active={editor.isActive("subscript")}
          command={() => run(() => editor.chain().focus().toggleSubscript().run())}
          title="Pedice"
        >
          x₂
        </ToolbarButton>

        <ToolbarDivider />

        <ToolbarButton
          active={editor.isActive("link")}
          command={setLink}
          title="Inserisci/modifica link"
        >
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>link</span>
        </ToolbarButton>

        {editor.isActive("link") && (
          <ToolbarButton
            command={() => run(() => editor.chain().focus().unsetLink().run())}
            title="Rimuovi link"
          >
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>link_off</span>
          </ToolbarButton>
        )}

        {materiaId && (
          <ToolbarButton
            active={editor.isActive("exerciseImage")}
            command={() => setImagePickerOpen(true)}
            title="Inserisci immagine dalla libreria del corso"
          >
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>image</span>
          </ToolbarButton>
        )}

        <ToolbarDivider />

        <ToolbarButton
          command={() => run(() => editor.chain().focus().unsetAllMarks().clearNodes().run())}
          title="Rimuovi formattazione"
        >
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>format_clear</span>
        </ToolbarButton>

        <ToolbarDivider />

        <ToolbarButton
          disabled={!editor.can().undo()}
          command={() => run(() => editor.chain().focus().undo().run())}
          title="Annulla (Ctrl+Z)"
        >
          ↶
        </ToolbarButton>

        <ToolbarButton
          disabled={!editor.can().redo()}
          command={() => run(() => editor.chain().focus().redo().run())}
          title="Ripristina (Ctrl+Y)"
        >
          ↷
        </ToolbarButton>
      </div>

      <div
        style={{
          position: "relative",
          minHeight: 140,
          background: "var(--bg-primary)",
        }}
      >
        <EditorContent editor={editor} style={{ minHeight: 140 }} />
      </div>

      {/* Footer: conteggio caratteri/parole */}
      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          gap: 14,
          padding: "6px 12px",
          borderTop: "1px solid var(--border-color)",
          background: "var(--bg-secondary)",
          fontSize: ".72rem",
          color: overLimit ? "var(--accent-danger)" : "var(--text-muted)",
        }}
      >
        <span>{words} {words === 1 ? "parola" : "parole"}</span>
        <span>
          {chars}{maxCharacters ? ` / ${maxCharacters}` : ""} caratteri
        </span>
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

      {/* Stili prodotti dalle estensioni Tiptap (placeholder, link, quote, ecc.) */}
      <style>{`
        .rich-text-editor-content p.is-editor-empty:first-child::before {
          content: attr(data-placeholder);
          float: left;
          color: var(--text-muted);
          pointer-events: none;
          height: 0;
        }
        .rich-text-editor-content a {
          color: var(--primary);
          text-decoration: underline;
        }
        .rich-text-editor-content blockquote {
          border-left: 3px solid var(--border-color);
          margin: 8px 0;
          padding-left: 12px;
          color: var(--text-secondary);
        }
        .rich-text-editor-content pre {
          background: var(--bg-secondary);
          border-radius: var(--radius-sm);
          padding: 10px 12px;
          overflow-x: auto;
          font-family: monospace;
          font-size: .85rem;
        }
        .rich-text-editor-content mark {
          background: #fde047;
          color: #111;
          border-radius: 2px;
          padding: 0 2px;
        }
        .rich-text-editor-content hr {
          border: none;
          border-top: 1px solid var(--border-color);
          margin: 12px 0;
        }
      `}</style>
    </div>
  );
}

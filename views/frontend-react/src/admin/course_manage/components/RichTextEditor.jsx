import React, { useEffect } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";

function ToolbarButton({ editor, command, active, children, title }) {
  return (
    <button
      type="button"
      title={title}
      onMouseDown={e => {
        e.preventDefault();
        command();
      }}
      className="btn btn-secondary"
      style={{
        minWidth: 34,
        padding: "6px 9px",
        fontWeight: active ? 800 : 500,
        background: active ? "var(--primary-light)" : undefined,
        borderColor: active ? "var(--primary)" : undefined,
      }}
    >
      {children}
    </button>
  );
}

export default function RichTextEditor({ value = "", onChange, placeholder = "Scrivi il testo dell'esercizio..." }) {
  const editor = useEditor({
  extensions: [
    StarterKit.configure({
      heading: {
        levels: [1, 2, 3],
      },
    }),
  ],

  content: value || "<p></p>",

  onUpdate: ({ editor }) => {
    onChange?.(editor.getHTML());
  },

  editorProps: {
    attributes: {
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

  // Quando il valore arriva dall'esterno (es. caricamento di un esercizio da modificare),
  // aggiorna l'editor solo se il contenuto è realmente diverso.
  useEffect(() => {
    if (!editor) return;

    const newValue = value || "<p></p>";
    if (editor.getHTML() !== newValue) {
      editor.commands.setContent(newValue, false);
    }
  }, [editor, value]);

  if (!editor) {
    return null;
  }

  const run = command => command();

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
          editor={editor}
          active={editor.isActive("bold")}
          command={() => run(() => editor.chain().focus().toggleBold().run())}
          title="Grassetto"
        >
          <strong>B</strong>
        </ToolbarButton>

        <ToolbarButton
          editor={editor}
          active={editor.isActive("italic")}
          command={() => run(() => editor.chain().focus().toggleItalic().run())}
          title="Corsivo"
        >
          <em>I</em>
        </ToolbarButton>

        <ToolbarButton
          editor={editor}
          active={editor.isActive("underline")}
          command={() => run(() => editor.chain().focus().toggleUnderline().run())}
          title="Sottolineato"
        >
          <u>U</u>
        </ToolbarButton>

        <ToolbarButton
          editor={editor}
          active={editor.isActive("strike")}
          command={() => run(() => editor.chain().focus().toggleStrike().run())}
          title="Barrato"
        >
          <s>S</s>
        </ToolbarButton>

        <span style={{ width: 1, height: 24, background: "var(--border-color)", margin: "0 3px" }} />

        <ToolbarButton
          editor={editor}
          active={editor.isActive("heading", { level: 1 })}
          command={() => run(() => editor.chain().focus().toggleHeading({ level: 1 }).run())}
          title="Titolo 1"
        >
          H1
        </ToolbarButton>

        <ToolbarButton
          editor={editor}
          active={editor.isActive("heading", { level: 2 })}
          command={() => run(() => editor.chain().focus().toggleHeading({ level: 2 }).run())}
          title="Titolo 2"
        >
          H2
        </ToolbarButton>

        <span style={{ width: 1, height: 24, background: "var(--border-color)", margin: "0 3px" }} />

        <ToolbarButton
          editor={editor}
          active={editor.isActive("bulletList")}
          command={() => run(() => editor.chain().focus().toggleBulletList().run())}
          title="Elenco puntato"
        >
          ••
        </ToolbarButton>

        <ToolbarButton
          editor={editor}
          active={editor.isActive("orderedList")}
          command={() => run(() => editor.chain().focus().toggleOrderedList().run())}
          title="Elenco numerato"
        >
          1.
        </ToolbarButton>

        <span style={{ width: 1, height: 24, background: "var(--border-color)", margin: "0 3px" }} />

        <ToolbarButton
          editor={editor}
          command={() => run(() => editor.chain().focus().undo().run())}
          title="Annulla"
        >
          ↶
        </ToolbarButton>

        <ToolbarButton
          editor={editor}
          command={() => run(() => editor.chain().focus().redo().run())}
          title="Ripristina"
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
        {editor.isEmpty && (
  <div
    style={{
      position: "absolute",
      top: 12,
      left: 12,
      color: "var(--text-muted)",
      pointerEvents: "none",
      fontSize: ".9rem",
    }}
  >
    {placeholder}
  </div>
)}

        <EditorContent
          editor={editor}
          style={{
            minHeight: 140,
          }}
        />
      </div>
    </div>
  );
}

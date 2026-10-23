import React, { useRef, useState } from "react";
import { uploadImmagini, MAX_IMAGE_BYTES, ACCEPTED_TYPES, formatBytes } from "./imageApi";

// ─────────────────────────────────────────────────────────────────────────────
// Area di caricamento immagini (clic o trascinamento, anche più file insieme)
// Props:
//   materiaId  – id del corso
//   onUploaded – callback({ caricate, errori }) al termine
//   compact    – variante ridotta (usata nel selettore dell'editor)
// ─────────────────────────────────────────────────────────────────────────────
export default function ImageUploadZone({ materiaId, onUploaded, compact = false }) {
  const inputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);
  const [progress, setProgress] = useState(null); // { done, total, name }

  async function handleFiles(files) {
    if (!files?.length || progress) return;
    const result = await uploadImmagini(materiaId, files, (done, total, name) => setProgress({ done, total, name }));
    setProgress(null);
    if (inputRef.current) inputRef.current.value = "";
    onUploaded?.(result);
  }

  return (
    <div
      className={`image-dropzone ${dragOver ? "dragover" : ""}`}
      style={compact ? { padding: "14px 12px" } : undefined}
      role="button"
      tabIndex={0}
      onClick={() => !progress && inputRef.current?.click()}
      onKeyDown={e => (e.key === "Enter" || e.key === " ") && !progress && inputRef.current?.click()}
      onDragOver={e => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={e => { e.preventDefault(); setDragOver(false); handleFiles(e.dataTransfer.files); }}
    >
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_TYPES.join(",")}
        multiple
        style={{ display: "none" }}
        onChange={e => handleFiles(e.target.files)}
      />
      <span className="material-symbols-outlined">{progress ? "hourglass_top" : "cloud_upload"}</span>
      {progress ? (
        <div style={{ fontWeight: 600 }}>
          Caricamento {Math.min(progress.done + 1, progress.total)} di {progress.total}
          {progress.name ? <>: <em>{progress.name}</em></> : null}…
        </div>
      ) : (
        <>
          <div style={{ fontWeight: 600 }}>
            Trascina qui le immagini oppure <span style={{ color: "var(--primary)" }}>clicca per sceglierle</span>
          </div>
          <div className="image-dropzone-hint">
            PNG, JPG, GIF o WEBP — max {formatBytes(MAX_IMAGE_BYTES)} per file. Ogni immagine riceve un ID univoco.
          </div>
        </>
      )}
    </div>
  );
}

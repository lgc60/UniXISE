/**
 * trova_latex_rotto.js
 *
 * Scansiona la tabella `esercizi` (colonna `testo`) e trova tutti i casi in cui,
 * dentro un blocco matematico delimitato da $...$ oppure $$...$$, è presente:
 *   - un vero e proprio a-capo (carattere \n reale, es. da un textarea/Invio)
 *   - la sequenza letterale backslash+n scritta come testo ("\n" scritto a mano
 *     pensando funzionasse come newline, invece del separatore LaTeX "\\")
 *
 * Questi sono i casi in cui MathJax fallisce il parsing e il frontend mostra
 * i simboli $ grezzi invece della formula renderizzata (vedi MathText.jsx,
 * dove l'errore di typesetPromise viene solo loggato in console e il testo
 * originale resta a video).
 *
 * USO:
 *   1. Copia questo file dentro il progetto backend (dove hai già la connessione
 *      db, es. affianco a admin.js) e adatta il require sotto al tuo modulo
 *      db reale (../../conn/db, come in admin.js), OPPURE
 *   2. Eseguilo standalone impostando le variabili d'ambiente:
 *        DB_HOST, DB_USER, DB_PASSWORD, DB_NAME
 *      e lanciandolo con: node trova_latex_rotto.js
 *
 * Il modulo mysql2 deve essere già una dipendenza del progetto (lo è quasi
 * certamente, dato che usi query parametrizzate con placeholder `?`).
 */

const mysql = require("mysql2/promise");

// Espressioni regolari per estrarre i blocchi matematici dal campo `testo`.
// Nota: $$...$$ va cercato PRIMA di $...$, altrimenti $$ verrebbe scomposto
// erroneamente in due delimitatori singoli.
const REGEX_DISPLAY = /\$\$([\s\S]*?)\$\$/g; // $$ ... $$
const REGEX_INLINE  = /\$([^$]*?)\$/g;       // $ ... $  (non-greedy, niente $ dentro)

function estraiBlocchiMatematici(testo) {
  if (!testo) return [];
  const blocchi = [];

  let match;
  // 1) blocchi display $$...$$
  const senzaDisplay = testo.replace(REGEX_DISPLAY, (full, contenuto) => {
    blocchi.push({ tipo: "display ($$...$$)", contenuto });
    return ""; // rimosso per non essere ri-matchato dalla regex inline
  });

  // 2) blocchi inline $...$
  while ((match = REGEX_INLINE.exec(senzaDisplay)) !== null) {
    blocchi.push({ tipo: "inline ($...$)", contenuto: match[1] });
  }

  return blocchi;
}

function trovaProblemi(contenuto) {
  const problemi = [];

  // Un vero carattere di a-capo dentro la formula (es. Invio premuto in un textarea)
  if (/\r|\n/.test(contenuto)) {
    problemi.push("newline reale (carattere di a-capo) dentro la formula");
  }

  // La sequenza letterale backslash+n scritta come testo (non un newline vero,
  // ma proprio i due caratteri '\' e 'n'), tipica di chi pensava fosse un a-capo
  if (/\\n(?!ot|abla|e)/.test(contenuto)) {
    // esclusione approssimativa di comandi LaTeX legittimi che iniziano per \n
    // (\not, \nabla, \ne...) per ridurre i falsi positivi
    problemi.push('sequenza letterale "\\n" (probabile newline scritto a mano invece di "\\\\")');
  }

  return problemi;
}

async function main() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "unixise",
  });

  try {
    const [esercizi] = await connection.query(
      "SELECT id, titolo, testo FROM esercizi WHERE testo LIKE '%$%'"
    );

    const risultati = [];

    for (const es of esercizi) {
      const blocchi = estraiBlocchiMatematici(es.testo);
      for (const blocco of blocchi) {
        const problemi = trovaProblemi(blocco.contenuto);
        if (problemi.length) {
          risultati.push({
            id: es.id,
            titolo: es.titolo,
            tipoBlocco: blocco.tipo,
            problemi,
            estratto: blocco.contenuto.slice(0, 120),
          });
        }
      }
    }

    if (!risultati.length) {
      console.log("Nessun problema trovato: tutti i blocchi $...$ / $$...$$ sembrano ben formati.");
      return;
    }

    console.log(`Trovati ${risultati.length} blocchi problematici:\n`);
    for (const r of risultati) {
      console.log(`- Esercizio #${r.id} "${r.titolo}"`);
      console.log(`  tipo blocco: ${r.tipoBlocco}`);
      console.log(`  problema:    ${r.problemi.join("; ")}`);
      console.log(`  estratto:    ${JSON.stringify(r.estratto)}`);
      console.log("");
    }

    console.log("Suggerimento: apri ciascun esercizio nell'editor, individua il punto");
    console.log('indicato ed elimina l\'a-capo/il "\\n" letterale sostituendolo con "\\\\"');
    console.log("(il separatore di riga corretto dentro ambienti come cases, align, ecc.).");
  } finally {
    await connection.end();
  }
}

main().catch((err) => {
  console.error("Errore durante la scansione:", err);
  process.exit(1);
});

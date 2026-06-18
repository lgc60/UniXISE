/**
 * Nexus Learning - Workspace Tabs & Execution Controller
 * Gestore accoppiato dei caricamenti asincroni, Monaco Editor e compilazione Quiz.
 */
window.Nexus = window.Nexus || {};

let assignmentData = [];      // Conterrà gli esercizi dell'esercitazione attiva
let activeExerciseIdx = 0;    // Indice dell'esercizio corretto mostrato
let monacoEditorInstance = null; // Istanza dell'editor di codice

// Mappa in-memory per preservare le risposte inserite dallo studente durante la navigazione
const studentAnswers = {
    code: {},    // Esempio: { 'idEsercizio': 'testo del codice compilato' }
    quiz: {}     // Esempio: { 'idEsercizio': [id_opzione_selezionata] o "stringa risposta aperta" }
};

// Database statico di fallback (coerente con l'immagine d'esame e le richieste)
const localAssignmentFallback = [
    {
        id: 101,
        id_tipo_domanda: 1, // Codice
        titolo: "Esercizio 1: Veicoli e Autobus (Ereditarietà)",
        tag_list: "classi, eccezioni, oop",
        testo: `
            <p>Si implementi una classe <strong>Autobus</strong> che estende la classe <strong>Veicolo</strong>.</p>
            <p>La classe <strong>Veicolo</strong> è composta da 3 attributi privati: <code>targa</code> (stringa alfanumerica di 7 caratteri), <code>colore</code> (stringa) e <code>n_ruote</code> (intero &gt; 0).</p>
            <p>Implementare l'eccezione <strong>VeicoloError</strong> che viene sollevata se i parametri passati al costruttore non sono conformi con gli attributi richiesti.</p>
            <p>Riscrivere il metodo <code>toString()</code> per la classe <strong>Veicolo</strong> che restituisce la stringa che elenca: <em>targa, n_ruote, colore</em>.</p>
            <p>La classe <strong>Autobus</strong> estende <strong>Veicolo</strong> con l'aggiunta dell'attributo privato <code>n_porte</code> (intero &gt; 0) e fissando l'attributo <code>n_ruote</code> = 4.</p>
        `,
        template_codice: `// Inserisci qui l'implementazione richiesta
class VeicoloError extends Error {
    constructor(msg) {
        super(msg);
        this.name = "VeicoloError";
    }
}

class Veicolo {
    #targa;
    #colore;
    #n_ruote;

    constructor(targa, colore, n_ruote) {
        if (typeof targa !== 'string' || targa.length !== 7) throw new VeicoloError("Targa errata");
        this.#targa = targa;
        this.#colore = colore;
        this.#n_ruote = n_ruote;
    }

    toString() {
        return \`Targa: \${this.#targa}, Ruote: \${this.#n_ruote}, Colore: \${this.#colore}\`;
    }
}

class Autobus extends Veicolo {
    #n_porte;
    constructor(targa, colore, n_porte) {
        super(targa, colore, 4);
        if (typeof n_porte !== 'number' || n_porte <= 0) throw new VeicoloError("Numero porte errato");
        this.#n_porte = n_porte;
    }
}`,
        test_cases: [
            { id: "tc1", title: "Inizializzazione Veicolo", desc: "Corretta associazione dei 3 parametri iniziali.", check: "new Veicolo('AA111BB', 'Rosso', 4).toString().includes('AA111BB')" },
            { id: "tc2", title: "Validazione Targa (7 car.)", desc: "La classe deve validare la targa e sollevare VeicoloError.", check: "(function() { try { new Veicolo('SHORT', 'Blu', 4); return false; } catch(e) { return e.name === 'VeicoloError'; } })()" },
            { id: "tc3", title: "Validazione Autobus", desc: "L'autobus fissa il numero di ruote a 4.", check: "new Autobus('CC111DD', 'Giallo', 2).toString().includes('Ruote: 4')" }
        ]
    },
    {
        id: 102,
        id_tipo_domanda: 2, // Scelta Singola
        titolo: "Domanda 2: Complessità Computazionale",
        tag_list: "teoria, complessità, informatica",
        testo: `
            <p>Qual è la complessità computazionale asintotica nel caso peggiore del noto algoritmo di ricerca <strong>Binary Search</strong>?</p>
            <p>Si ipotizzi di eseguire l'operazione su un array ordinato contenente $N$ elementi distinti.</p>
        `,
        opzioni_mock: [
            { id: 1, testo_opzione: "Lineare $O(N)$" },
            { id: 2, testo_opzione: "Logaritmica $O(\\log N)$" },
            { id: 3, testo_opzione: "Lineartorica $O(N \\log N)$" },
            { id: 4, testo_opzione: "Costante $O(1)$" }
        ]
    },
    {
        id: 103,
        id_tipo_domanda: 3, // Scelta Multipla
        titolo: "Domanda 3: Strutture Dati ad Albero",
        tag_list: "strutture dati, alberi",
        testo: `
            <p>Sia $T$ un <strong>Albero Binario di Ricerca (BST)</strong> valido.</p>
            <p>Seleziona <strong>tutte</strong> le affermazioni corrette riguardanti le proprietà dei nodi del BST:</p>
        `,
        opzioni_mock: [
            { id: 5, testo_opzione: "Il sottoalbero sinistro di un nodo contiene solo nodi con chiavi minori della chiave del nodo stesso." },
            { id: 6, testo_opzione: "Il sottoalbero destro di un nodo contiene solo nodi con chiavi maggiori della chiave del nodo stesso." },
            { id: 7, testo_opzione: "Una visita in-order dell'albero restituisce le chiavi in ordine decrescente." },
            { id: 8, testo_opzione: "Un albero binario di ricerca non ha limiti sul numero di figli per nodo." }
        ]
    },
    {
        id: 104,
        id_tipo_domanda: 4, // Risposta Aperta
        titolo: "Domanda 4: Definizione di Heap",
        tag_list: "strutture dati, heap",
        testo: `
            <p>Fornisci una breve definizione di un <strong>Min-Heap</strong>.</p>
            <p>Descrivi in particolare la proprietà di ordinamento dei nodi rispetto alla chiave del nodo radice.</p>
        `
    }
];

document.addEventListener('DOMContentLoaded', () => {
    const params = new URLSearchParams(window.location.search);
    const idEsercitazione = params.get("id") || "1";

    // Configura bottoni di navigazione rapidi
    document.getElementById('prevExerciseBtn').onclick = () => navigateExercise(-1);
    document.getElementById('nextExerciseBtn').onclick = () => navigateExercise(1);

    // Gestione Tab del pannello di compilazione/test
    const tabResultBtn = document.getElementById('tabResultBtn');
    const tabCasesBtn = document.getElementById('tabCasesBtn');
    if (tabResultBtn && tabCasesBtn) {
        tabResultBtn.onclick = () => {
            tabResultBtn.classList.add('active');
            tabCasesBtn.classList.remove('active');
            document.getElementById('panelResult').style.display = 'block';
            document.getElementById('panelCases').style.display = 'none';
        };
        tabCasesBtn.onclick = () => {
            tabCasesBtn.classList.add('active');
            tabResultBtn.classList.remove('active');
            document.getElementById('panelResult').style.display = 'none';
            document.getElementById('panelCases').style.display = 'block';
        };
    }

    // Chiamata all'endpoint Node.js o caricamento locale
    fetch(`/api/esercitazioni/${idEsercitazione}`)
        .then(response => {
            if (!response.ok) throw new Error("API Offline / Static View Mode");
            return response.json();
        })
        .then(data => {
            assignmentData = data;
            initializeWorkspace();
        })
        .catch(err => {
            console.warn("Utilizzo database statico di fallback:", err.message);
            assignmentData = localAssignmentFallback;
            initializeWorkspace();
        });
});

function initializeWorkspace() {
    activeExerciseIdx = 0;
    loadExercise(activeExerciseIdx);
}

function renderExerciseTabs() {
    const container = document.getElementById('exerciseTabsList');
    container.innerHTML = "";

    assignmentData.forEach((exercise, index) => {
        const btn = document.createElement('button');
        btn.className = "exercise-tab-btn";
        if (index === activeExerciseIdx) {
            btn.classList.add("active");
        }

        // Recupera badge di completamento
        let badgeType = "unstarted";
        const hasAnswer = studentAnswers.code[exercise.id] || studentAnswers.quiz[exercise.id];
        if (hasAnswer && hasAnswer.length !== 0) {
            badgeType = "success";
        }

        btn.innerHTML = `
            <span class="tab-badge ${badgeType}"></span>
            Esercizio ${index + 1}
        `;
        btn.onclick = () => loadExercise(index);
        container.appendChild(btn);
    });

    // Aggiorna navigazione frecce
    document.getElementById('prevExerciseBtn').disabled = activeExerciseIdx === 0;
    document.getElementById('nextExerciseBtn').disabled = activeExerciseIdx === assignmentData.length - 1;
}

function navigateExercise(direction) {
    const targetIdx = activeExerciseIdx + direction;
    if (targetIdx >= 0 && targetIdx < assignmentData.length) {
        loadExercise(targetIdx);
    }
}

function loadExercise(index) {
    // Salva lo stato temporaneo della risposta precedente prima di effettuare il cambio
    saveCurrentAnswerState();

    activeExerciseIdx = index;
    const exercise = assignmentData[index];

    // Aggiorna intestazione e descrizione
    document.getElementById("exercise_title").textContent = exercise.titolo;
    document.getElementById("exercise_text").innerHTML = exercise.testo;

    // Configura i Tag associati
    const tagsContainer = document.getElementById("exercise_tags");
    tagsContainer.innerHTML = "";
    if (exercise.tag_list) {
        exercise.tag_list.split(',').forEach(tag => {
            const span = document.createElement('span');
            span.className = 'exercise-tag';
            span.textContent = tag.trim();
            tagsContainer.appendChild(span);
        });
    }

    // Configura il layout condizionale
    toggleLayoutMode(exercise);

    // Formatta LaTeX
    if (window.MathJax && window.MathJax.typesetPromise) {
        window.MathJax.typesetPromise();
    }

    // Aggiorna le schede di selezione superiore
    renderExerciseTabs();
}

function toggleLayoutMode(exercise) {
    const codingRow = document.getElementById("workspaceRow");
    const writtenArea = document.getElementById("answerArea");

    if (exercise.id_tipo_domanda == 1) {
        // Mostra editor, nascondi quiz
        codingRow.style.display = "flex";
        writtenArea.style.display = "none";
        
        initializeMonacoEditor(exercise);
        renderTestCasesView(exercise);
    } else {
        // Mostra quiz, nascondi editor
        codingRow.style.display = "none";
        writtenArea.style.display = "block";

        renderWrittenQuestionView(exercise);
    }
}

function initializeMonacoEditor(exercise) {
    const container = document.getElementById('editor-container');
    if (!container) return;

    // Configurazione essenziale di require prima del caricamento (risolve Monaco vuoto)
    if (typeof require !== 'undefined') {
        require.config({ paths: { 'vs': 'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.39.0/min/vs' } });
    }

    const savedCode = studentAnswers.code[exercise.id] || exercise.template_codice || "// Scrivi qui il tuo codice...\n";

    if (monacoEditorInstance) {
        monacoEditorInstance.setValue(savedCode);
        return;
    }

    require(['vs/editor/editor.main'], function() {
        const currentTheme = (window.Nexus && window.Nexus.Theme && window.Nexus.Theme.getSavedTheme() === 'light') ? 'vs' : 'vs-dark';
        
        monacoEditorInstance = monaco.editor.create(container, {
            value: savedCode,
            language: 'javascript',
            theme: currentTheme,
            fontSize: 14,
            fontFamily: 'Fira Code, monospace',
            automaticLayout: true,
            minimap: { enabled: false },
            scrollbar: {
                vertical: 'visible',
                horizontal: 'visible'
            }
        });

        if (window.Nexus && window.Nexus.registry) {
            window.Nexus.registry.editorInstance = monacoEditorInstance;
        }
    });
}

function renderTestCasesView(exercise) {
    const container = document.getElementById('testCasesContainer');
    if (!container) return;
    
    container.innerHTML = "";
    const testcases = exercise.test_cases || [];
    if (testcases.length === 0) {
        container.innerHTML = `<div class="modal-empty-state">Nessun test case associato a questo esercizio.</div>`;
        return;
    }

    testcases.forEach(tc => {
        container.innerHTML += `
            <div class="testcase-item" id="${tc.id}" style="border-left: 4px solid var(--text-muted); background: var(--bg-primary); padding: 16px; border-radius: var(--radius-sm); margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center;">
                <div class="testcase-info" style="display: flex; flex-direction: column; gap: 4px;">
                    <span class="testcase-title" style="font-weight: 700;">${tc.title}</span>
                    <span class="testcase-desc" style="font-size: 0.8rem; color: var(--text-secondary);">${tc.desc}</span>
                </div>
                <span class="testcase-status status-untested" id="${tc.id}-status" style="font-weight: 700; font-size: 0.85rem; color: var(--text-muted);">Non testato</span>
            </div>
        `;
    });

    const consoleBox = document.getElementById('consoleBox');
    if (consoleBox) {
        consoleBox.className = "console-output empty";
        consoleBox.textContent = "Fai clic su 'Valuta Esercizio' per compilare e testare il tuo codice.";
    }
}

function renderWrittenQuestionView(exercise) {
    const container = document.getElementById("answerArea");
    if (!container) return;

    container.innerHTML = "";
    let inputMarkup = "";

    if (exercise.id_tipo_domanda === 2) {
        inputMarkup = `
            <h2 class="quiz-panel-title" style="font-size: 1.1rem; font-weight: 800; margin-bottom: 16px;">Seleziona un'opzione di risposta:</h2>
            <div class="quiz-container" id="quizOptionsWrapper" style="display: flex; flex-direction: column; gap: 14px;"></div>
        `;
    } 
    else if (exercise.id_tipo_domanda === 3) {
        inputMarkup = `
            <h2 class="quiz-panel-title" style="font-size: 1.1rem; font-weight: 800; margin-bottom: 16px;">Seleziona una o più risposte corrette:</h2>
            <div class="quiz-container" id="quizOptionsWrapper" style="display: flex; flex-direction: column; gap: 14px;"></div>
        `;
    } 
    else if (exercise.id_tipo_domanda === 4) {
        const prefilledText = studentAnswers.quiz[exercise.id] || "";
        inputMarkup = `
            <h2 class="quiz-panel-title" style="font-size: 1.1rem; font-weight: 800; margin-bottom: 16px;">Scrivi qui la tua risposta per la valutazione del docente:</h2>
            <div class="quiz-container" style="display: flex; flex-direction: column; gap: 14px;">
                <textarea class="quiz-fill-input" id="openAnswerArea" rows="8" placeholder="Inserisci il testo qui..." style="width: 100%; padding: 14px 16px; border-radius: var(--radius-sm); border: 1px solid var(--border-color); background-color: var(--bg-primary); color: var(--text-primary); font-family: var(--font-mono); font-size: 0.95rem; outline: none; transition: border-color 0.2s;">${prefilledText}</textarea>
            </div>
        `;
    }

    container.innerHTML = `
        <div class="feedback-container-card" style="background-color: var(--bg-secondary); border: 1px solid var(--border-color); border-radius: var(--radius-lg); overflow: hidden; display: flex; flex-direction: column; box-shadow: var(--shadow-md);">
            <div class="tabs-nav" style="display: flex; background-color: var(--bg-primary); border-bottom: 1px solid var(--border-color); padding: 0 16px; height: 50px; align-items: flex-end;">
                <div class="tab-button active" style="padding: 12px 20px; font-size: 0.85rem; font-weight: 700; color: var(--primary); border-bottom: 3px solid var(--primary); display: flex; align-items: center; gap: 8px;">
                    <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"/>
                    </svg>
                    Modulo Risposta d'Esame
                </div>
            </div>
            <div class="tabs-content" style="padding: 24px; display: flex; flex-direction: column; justify-content: space-between;">
                ${inputMarkup}
                <div class="quiz-actions" style="margin-top: 24px; display: flex; justify-content: flex-end; border-top: 1px solid var(--border-color); padding-top: 20px;">
                    <button class="btn btn-primary" id="saveWrittenAnswerBtn">Salva risposta temporanea</button>
                </div>
            </div>
        </div>
    `;

    if (exercise.id_tipo_domanda === 2 || exercise.id_tipo_domanda === 3) {
        fetchOptionsForExercise(exercise);
    }

    document.getElementById('saveWrittenAnswerBtn').onclick = () => {
        saveCurrentAnswerState();
        window.Nexus.Toast.show("Risposta Salvata", "La risposta è stata registrata localmente sul foglio d'esame.", "success");
        renderExerciseTabs();
    };
}

function fetchOptionsForExercise(exercise) {
    const optionsContainer = document.getElementById('quizOptionsWrapper');
    if (!optionsContainer) return;

    fetch(`/api/esercizi/${exercise.id}/opzioni`)
        .then(response => {
            if (!response.ok) throw new Error("Fallback static");
            return response.json();
        })
        .then(options => {
            renderOptionsMarkup(exercise, options);
        })
        .catch(() => {
            const fallbackOptions = exercise.opzioni_mock || [];
            renderOptionsMarkup(exercise, fallbackOptions);
        });
}

function renderOptionsMarkup(exercise, options) {
    const container = document.getElementById('quizOptionsWrapper');
    if (!container) return;
    container.innerHTML = "";

    const userSelected = studentAnswers.quiz[exercise.id] || [];

    options.forEach(opt => {
        const isSelected = userSelected.includes(opt.id);
        const inputType = exercise.id_tipo_domanda === 2 ? 'radio' : 'checkbox';
        const inputName = exercise.id_tipo_domanda === 2 ? 'singleChoiceGroup' : `multiChoice_${opt.id}`;

        const item = document.createElement('div');
        item.className = `quiz-option ${isSelected ? 'selected' : ''}`;
        item.style.cssText = "display: flex; align-items: center; gap: 12px; padding: 16px; background-color: var(--bg-primary); border: 1px solid var(--border-color); border-radius: var(--radius-sm); cursor: pointer; transition: all 0.2s;";
        item.innerHTML = `
            <input class="quiz-input-choice" type="${inputType}" name="${inputName}" id="opt_${opt.id}" ${isSelected ? 'checked' : ''} style="width: 18px; height: 18px; accent-color: var(--primary); cursor: pointer;">
            <span class="quiz-option-text" style="font-size: 0.95rem; font-weight: 600;">${opt.testo_opzione}</span>
        `;

        item.onclick = (e) => {
            const inputCheckbox = item.querySelector('input');
            if (e.target !== inputCheckbox) {
                inputCheckbox.checked = !inputCheckbox.checked;
            }
            
            if (exercise.id_tipo_domanda === 2) {
                document.querySelectorAll('.quiz-option').forEach(el => {
                    el.classList.remove('selected');
                    el.style.borderColor = "var(--border-color)";
                    el.style.backgroundColor = "var(--bg-primary)";
                });
                item.classList.add('selected');
                item.style.borderColor = "var(--primary)";
                item.style.backgroundColor = "var(--primary-light)";
            } else {
                if (inputCheckbox.checked) {
                    item.classList.add('selected');
                    item.style.borderColor = "var(--primary)";
                    item.style.backgroundColor = "var(--primary-light)";
                } else {
                    item.classList.remove('selected');
                    item.style.borderColor = "var(--border-color)";
                    item.style.backgroundColor = "var(--bg-primary)";
                }
            }
        };

        // Hover aesthetics
        item.onmouseenter = () => {
            if (!item.classList.contains('selected')) {
                item.style.borderColor = "var(--primary)";
            }
        };
        item.onmouseleave = () => {
            if (!item.classList.contains('selected')) {
                item.style.borderColor = "var(--border-color)";
            }
        };

        container.appendChild(item);
    });

    if (window.MathJax && window.MathJax.typesetPromise) {
        window.MathJax.typesetPromise();
    }
}

function saveCurrentAnswerState() {
    if (assignmentData.length === 0) return;

    const currentExercise = assignmentData[activeExerciseIdx];
    if (!currentExercise) return;
    
    if (currentExercise.id_tipo_domanda === 1) {
        if (monacoEditorInstance) {
            studentAnswers.code[currentExercise.id] = monacoEditorInstance.getValue();
        }
    } 
    else if (currentExercise.id_tipo_domanda === 2 || currentExercise.id_tipo_domanda === 3) {
        const selectedIds = [];
        document.querySelectorAll('.quiz-option input').forEach(input => {
            if (input.checked) {
                const optId = parseInt(input.id.replace('opt_', ''), 10);
                selectedIds.push(optId);
            }
        });
        studentAnswers.quiz[currentExercise.id] = selectedIds;
    } 
    else if (currentExercise.id_tipo_domanda === 4) {
        const textarea = document.getElementById('openAnswerArea');
        if (textarea) {
            studentAnswers.quiz[currentExercise.id] = textarea.value;
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const runBtn = document.getElementById('runBtn');
    if (runBtn) {
        runBtn.addEventListener('click', evaluateCodingExercise);
    }
});

function evaluateCodingExercise() {
    if (!monacoEditorInstance) return;

    const codeToExecute = monacoEditorInstance.getValue();
    const consoleBox = document.getElementById('consoleBox');
    const exercise = assignmentData[activeExerciseIdx];

    consoleBox.classList.remove('empty', 'error');
    consoleBox.textContent = "Inizializzazione compilazione ed esecuzione in Sandbox locale...\n";

    try {
        const sandboxRunner = new Function(`
            ${codeToExecute}
            return { Veicolo, Autobus, VeicoloError };
        `);

        const classes = sandboxRunner();
        const { Veicolo, Autobus, VeicoloError } = classes;

        consoleBox.textContent += "-> Caricamento classi completato.\n";

        let allPassed = true;
        const testcases = exercise.test_cases || [];

        testcases.forEach(tc => {
            try {
                const checkFn = new Function('Veicolo', 'Autobus', 'VeicoloError', `return ${tc.check};`);
                const outcome = checkFn(Veicolo, Autobus, VeicoloError);

                if (outcome === true) {
                    setTestCaseStatus(tc.id, true);
                    consoleBox.textContent += `✓ [SUPERATO] ${tc.title}\n`;
                } else {
                    throw new Error("Asserzione logica non soddisfatta.");
                }
            } catch(tcError) {
                allPassed = false;
                setTestCaseStatus(tc.id, false, tcError.message);
                consoleBox.textContent += `✗ [FALLITO] ${tc.title}: ${tcError.message}\n`;
            }
        });

        if (allPassed) {
            consoleBox.innerHTML = `[ESITO SUCCESSO] Complimenti! Tutti i test-case sono stati superati correttamente.\n\n` + consoleBox.innerHTML;
            window.Nexus.Toast.show("Test Superati!", "Tutte le asserzioni del docente sono OK.", "success");
        } else {
            consoleBox.classList.add('error');
            window.Nexus.Toast.show("Esito Parziale", "Risolvi gli errori riscontrati nei test-case.", "error");
        }

        document.getElementById('tabCasesBtn').click();

    } catch (runtimeError) {
        consoleBox.classList.add('error');
        consoleBox.textContent += `\n[ERRORE COMPILAZIONE / RUNTIME]: ${runtimeError.message}\n\n` +
            `Controlla che:\n` +
            `1. Tutte le classi richieste siano esportate correttamente.\n` +
            `2. Non siano presenti errori di sintassi o parentesi aperte.\n` +
            `3. Non si stia richiamando un attributo privato al di fuori della classe (#campo).`;
        
        if (exercise.test_cases) {
            exercise.test_cases.forEach(tc => setTestCaseStatus(tc.id, false, "Errore di runtime globale."));
        }

        document.getElementById('tabResultBtn').click();
        window.Nexus.Toast.show("Errore di compilazione", runtimeError.message, "error");
    }
}

function setTestCaseStatus(elementId, passed, errorMessage = "") {
    const el = document.getElementById(`${elementId}-status`);
    const item = document.getElementById(elementId);
    if (!el || !item) return;
    
    if (passed) {
        el.className = "testcase-status status-passed";
        el.style.color = "var(--accent-success)";
        el.innerHTML = `✓ Superato`;
        item.style.borderLeft = "4px solid var(--accent-success)";
    } else {
        el.className = "testcase-status status-failed";
        el.style.color = "var(--accent-danger)";
        el.innerHTML = `✗ Fallito: ${errorMessage}`;
        item.style.borderLeft = "4px solid var(--accent-danger)";
    }
}
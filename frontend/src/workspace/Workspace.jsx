import React, { useState, useEffect, useRef } from 'react';
import { useContext } from "react";

import ExerciseTabs from './components/ExerciseTabs.jsx';
import CodePanel from './components/CodePanel.jsx';
import SingleChoicePanel from './components/SingleChoicePanel.jsx';
import MultipleChoicePanel from './components/MultipleChoicePanel.jsx';
import OpenAnswerPanel from './components/OpenAnswerPanel.jsx';
import CompletionPanel from './components/CompletionPanel.jsx';
import SelectChoicePanel from './components/SelectChoicePanel.jsx';
import MultiQuestionPanel from './components/MultiQuestionPanel.jsx';
import MathText from './components/MathText.jsx';
import Timer from "./components/Timer.jsx";

// context
import ModalContext from "../global_components/modal/ModalContext.jsx";
import TriggerNotificationContext from "../global_components/triggerNotification/TriggerNotificationContext.jsx";

import UserProfile from "../global_components/userProfile/UserProfile.jsx";

import Loader from "../global_components/loader/Loader"

import AITutorPanel from "./components/AITutorPanel.jsx";
import "./components/AITutorPanel.css";





// Sovrascrive temporaneamente il fetch nativo
const originalFetch = window.fetch;

window.fetch = async (...args) => {
  const response = await originalFetch(...args);
  
  // Se il server risponde 401 (Non Autorizzato/Sessione scaduta)
  if (response.status === 401) {
    // Reindirizza subito al login
    window.location.href = "/login_page/"; 
  }
  
  return response;
};




/**
 * COMPONENTE MASTER / ENTRY POINT: App (WorkspacePage)
 */
export default function App() {
  const [saveStatus, setSaveStatus] = useState("saved");
  const [exercises, setExercises] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'dark');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  // stato delle risposte degli studenti
  const [savedAnswers, setSavedAnswers] = useState({}); // { id_esercizio: string | array }

  // stato per i risultati dei test case sugli esercizi di codice
  const [savedTestResults, setSavedTestResults] = useState({});
  
  // stato per i risultati dei test case
  const [testResults, setTestResults] = useState([]);



  //context per il modal e per le notification
  const { openModal } = useContext(ModalContext);
  const { triggerNotification } = useContext(TriggerNotificationContext);


  const [infoEsercitazione, setInfoEsercitazione] = useState({})




  // get dei param query
  const params = new URLSearchParams(window.location.search);

  const idEsercitazione = params.get("id")
  const idCorso = params.get("idcorso")

  const [nomeMateria, setNomeMateria] = useState("")

  // stato per il pannello del tutor AI (modalità esercitazione: hint
  // progressivi legati al singolo esercizio corrente)
  const [tutorOpen, setTutorOpen] = useState(false)




  //#region GET INFORMAZIONI ESERCITAZIONE/ESAME
useEffect(() => {
  if (!idEsercitazione) return;
 
  fetch(`/api/esercitazioni/${idEsercitazione}/info`)
    .then((res) => {
      if (!res.ok) {
        throw new Error("Errore nel caricamento dell'esercitazione.");
      }
      return res.json();
    })
    .then((data) => {
      setInfoEsercitazione(data)
 
      // se è già stata consegnata, vado subito alla revisione:
      // controllo qui, appena arrivano i dati, invece di aspettare
      // il render successivo (evita che il Timer si monti su un
      // esame già scaduto/consegnato e richiami onExpire di nuovo)
      if (data.consegnata) {
        window.location.href = 'rev/?id=' + idEsercitazione + '&idcorso=' + idCorso;
      }
    })
    .catch((err) => {
      console.error(err);
    });
 
}, []);
  //#endregion




  

//#region CARICAMENTO ESERCIZI
useEffect(() => {

  if (!idEsercitazione || !idCorso) {

    setErrorMsg(
      "Alcuni parametri nella query sono errati o mancanti"
    );

    setLoading(false);

    return;

  }


// get nome materia
  fetch('/api/materie/'+idCorso)
  .then(r => r.json())
  .then(r => setNomeMateria(r["info_materia"]["nome_materia"]))



  setLoading(true);


  fetch(
    `/api/esercitazioni/?id=${idEsercitazione}`
  )
  .then(res => {

    if (!res.ok) {

      throw new Error(
        "Errore nel caricamento dell'esercitazione."
      );

    }

    return res.json();

  })
  .then(async data => {

    const initialAnswers = {};


    const idFiglioToPadre = {};

    const parsedExercises =
      data.map(ex => {

        if (ex.figli && ex.figli.length > 0) {

          initialAnswers[ex.id] = {};
          ex.figli.forEach(f => {
            idFiglioToPadre[f.id] = ex.id;
          });

        }
        else if (ex.id_tipo_domanda === 1) {

          initialAnswers[ex.id] =
            ex.codiceIniziale || "";

        }
        else if (ex.id_tipo_domanda === 3) {

          initialAnswers[ex.id] = [];

        }
        else {

          initialAnswers[ex.id] = "";

        }

        return {
          ...ex,
          answered: false
        };

      });

    const rispostaResponse =
      await fetch(
        `/api/risposte?idEsercitazione=${idEsercitazione}`
      );

    const risposteSalvate =
      await rispostaResponse.json();

    const initialTestResults = {};

    risposteSalvate.forEach(r => {

      const idPadre = idFiglioToPadre[r.id_esercizio];

      if (idPadre) {
        // Risposta di una sotto-domanda: va annidata sotto il container
        initialAnswers[idPadre] = {
          ...initialAnswers[idPadre],
          [r.id_esercizio]: JSON.parse(r.risposta)
        };
        return;
      }

      if (
        initialAnswers[r.id_esercizio] &&
        typeof initialAnswers[r.id_esercizio] === "object" &&
        !Array.isArray(initialAnswers[r.id_esercizio])
      ) {
        // Riga aggregata del container stesso: non contiene risposte utilizzabili qui
        return;
      }

      initialAnswers[
        r.id_esercizio
      ] =
        JSON.parse(
          r.risposta
        );

      if (r.esito_test_case) {

        initialTestResults[
          r.id_esercizio
        ] =
          JSON.parse(
            r.esito_test_case
          );

      }

    });

    const exercisesWithState =
      parsedExercises.map(ex => {

        const risposta =
          initialAnswers[ex.id];

        let answered = false;

        if (ex.id_tipo_domanda === 1) {

          answered =
            typeof risposta === "string" &&
            risposta.trim() !== "";

        }
        else if (ex.id_tipo_domanda === 3) {

          answered =
            Array.isArray(risposta) &&
            risposta.length > 0;

        }
        else {

          answered =
            typeof risposta === "string" &&
            risposta.trim() !== "";

        }

        return {
          ...ex,
          answered
        };

      });

    setExercises(
      exercisesWithState
    );

    setSavedAnswers(
      initialAnswers
    );

    setSavedTestResults(
      initialTestResults
    );

    setLoading(false);

  })
  .catch(err => {

    setErrorMsg(
      err.message
    );

    setLoading(false);

    setSaveStatus(
      "error"
    );

  });

}, []);

//#endregion



  // Gestione dinamica del tema dark/light
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);





    // se cambia esercizio, aggiorna i risultati dei test case
  useEffect(() => {

    const currentEx = exercises[currentIdx];

    if (!currentEx) return;

    setTestResults(
        savedTestResults[currentEx.id] || []
    );

}, [currentIdx, exercises, savedTestResults]);








//#region SALVATAGGIO RISPOSTE UTENTE

const handleSaveAnswer = async () => {

    const currentEx = exercises[currentIdx];
    const answer = savedAnswers[currentEx.id];

    const params = new URLSearchParams(window.location.search);
    const idEsercitazione = params.get("id");

    try {
        setSaveStatus("saving");

        let response;

        if (currentEx.figli && currentEx.figli.length > 0) {
            // Esercizio composito: invio batch di tutte le sotto-risposte
            const risposteGruppo = currentEx.figli.map(figlio => ({
                idEsercizio: figlio.id,
                risposta: (answer && answer[figlio.id]) ?? "",
                esitoTestCase: [],
            }));

            response = await fetch("/api/risposte", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    idEsercitazione,
                    idEsercizioPadre: currentEx.id,
                    modalitaPunteggio: currentEx.modalita_punteggio,
                    risposteGruppo,
                }),
            });
        } else {
            response = await fetch("/api/risposte", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    idEsercitazione,
                    idEsercizio: currentEx.id,
                    risposta: answer,
                    esitoTestCase: savedTestResults[currentEx.id] || [],
                }),
            });
        }

        if (!response.ok) {
            throw new Error("Errore durante il salvataggio");
        }

        let answered = false;
        if (currentEx.figli && currentEx.figli.length > 0) {
            answered = Object.values(answer || {}).some(
                v => (typeof v === "string" && v.trim() !== "") || (Array.isArray(v) && v.length > 0)
            );
        } else if (currentEx.id_tipo_domanda === 1) {
            answered = typeof answer === "string" && answer.trim() !== "";
        } else if (currentEx.id_tipo_domanda === 3) {
            answered = Array.isArray(answer) && answer.length > 0;
        } else {
            answered = typeof answer === "string" && answer.trim() !== "";
        }

        setExercises(prev =>
            prev.map(ex => ex.id === currentEx.id ? { ...ex, answered } : ex)
        );

        triggerNotification("Risposta Salvata", "La risposta è stata salvata sul server.", "success");
        setSaveStatus("saved");

    } catch (err) {
        console.error(err);
        setSaveStatus("error");
        triggerNotification("Errore", "Impossibile salvare la risposta.", "error");
    }

};

//#endregion






//#region CONSEGNA ESAME/ESERCITAZIONE

const consegna = async () => {

    const params =
        new URLSearchParams(
            window.location.search
        );

    const idEsercitazione =
        params.get("id");

        

    const response =
        await fetch(
            `/api/esercitazioni/${idEsercitazione}/consegna`,
            {
                method: "POST",
                headers: {
                    "Content-Type":
                        "application/json"
                },
                body: JSON.stringify({
                    risposte: savedAnswers
                })
            }
        );

    // 409: già consegnata (es. esame scaduto chiuso dal server), si va alla revisione
    if (!response.ok && response.status !== 409) {
      triggerNotification(
            "Errore nella consegna",
            "Consegna non avvenuta correttamente",
            "error"
        );
        throw new Error(
            "Errore durante la consegna"
        );
    } else {
      triggerNotification(
            "Consegna avvenuta",
            "La consegna è avvenuta con successo.",
            "success"
        );
        
        // navigo direttamente alla revisione invece di fare reload:
        // un reload rilancerebbe il fetch di /info, e se nel frattempo
        // il Timer (già scaduto) si rimontasse prima che arrivi la
        // risposta con consegnata:1, richiamerebbe di nuovo onExpire
        // -> consegna() -> reload, creando un loop
        window.location.href = 'rev/?id=' + idEsercitazione + '&idcorso=' + idCorso;
    }

};

//#endregion













//#region RUNNER CODICE IN SANDBOX (route /execute)
const handleRunCode = async () => {

    const currentEx =
        exercises[currentIdx];

    const code =
        savedAnswers[currentEx.id] || "";


    try {

        const response =
            await fetch(
                "/api/execute",
                {
                    method: "POST",
                    headers: {
                        "Content-Type":
                            "application/json"
                    },
                    body: JSON.stringify({
                        codice: code,
                        idEsercizio: currentEx.id,
                        lang: currentEx.lang,
                        evalComplexity: currentEx.evaluate_complexity
                    })
                }
            );

        const result =
            await response.json();

        setTestResults(result)

        setSavedTestResults(prev => ({
    ...prev,
    [currentEx.id]: result
}));

    }
    catch(err){

        console.error(err);

    }

};
//#endregion





  const handleUpdateAnswerState = (value) => {
    
    const currentEx = exercises[currentIdx];
    setSavedAnswers(prev => ({ ...prev, [currentEx.id]: value }));

    setSaveStatus("unsaved");
  };




  if (errorMsg) {
    return (
      <div className="workspace-wrapper" style={{ padding: '100px 24px', textAlign: 'center' }}>
        <h2 style={{ color: 'var(--accent-danger)' }}>Errore di Inizializzazione Workspace</h2>
        <p style={{ marginTop: '16px', color: 'var(--text-secondary)' }}>{errorMsg}</p>
      </div>
    );
  }

  if (loading) {
    return <Loader />
  }



  // se l'esercitazione è già stata consegnata, reindirizza automaticamente alla revisione
if(infoEsercitazione.consegnata){
    window.location.href = 'rev/?id=' + idEsercitazione + '&idcorso=' + idCorso;
  }



  const activeExercise = exercises[currentIdx];

  return (
    <>
    <div className="workspace-body-layout" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      

      {/* NAVBAR DI TESTA */}
      <header className="navbar">
        <div class="nav-left">
          <a href={"../course_page/?id=" + idCorso} class="back-link">
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Torna al Corso
          </a>
          <div className="breadcrumbs">
            <span>Corsi</span>
            <span>/</span>
            <span>{nomeMateria}</span>
            <span>/</span>
            <span className="active">Esercitazione</span>
          </div>
        </div>

        <div className="nav-right">
          <div
    className={`save-indicator ${saveStatus}`}
>
    <span className="material-symbols-outlined">

        {saveStatus === "saved" &&
            "cloud_done"
        }

        {saveStatus === "saving" &&
            "sync"
        }

        {saveStatus === "unsaved" &&
            "warning"
        }

        {saveStatus === "error" &&
            "error"
        }

    </span>

    {saveStatus === "saved" &&
        "Sincronizzato in Cloud"
    }

    {saveStatus === "saving" &&
        "Salvataggio..."
    }

    {saveStatus === "unsaved" &&
        "Modifiche non salvate"
    }

    {saveStatus === "error" &&
        "Errore di sincronizzazione"
    }

</div>



{(infoEsercitazione.tipo === "ESAME" && infoEsercitazione.data_ora_scadenza != null && !infoEsercitazione.consegnata) && 

    <Timer
    dataInizio={infoEsercitazione.data_ora_inizio}
    dataScadenza={infoEsercitazione.data_ora_scadenza}
    onExpire={() => {
      triggerNotification(
            "Tempo scaduto",
            "L'esame è stato consegnato automaticamente.",
            "warning"
        );

        consegna()
    }}
  />
}



<button
    className="theme-toggle-btn"
    onClick={() => {

  openModal({

    title: "Info",

    content:
        <>
            <h3>Benvenuto nel workspace!</h3>
            <p>Puoi rispondere alle domande normalmente nei riquadri. Puoi cambiare il tema tra chiaro e scuro. Puoi salvare i tuoi progressi dell'esercitazione, cliccando sul pulsante con l'icona "<span class="material-symbols-outlined">
save
</span>", e puoi consegnare cliccando su "<span class="material-symbols-outlined">
send
</span>".</p><br></br>
<p><b>PUNTI:</b> per ogni risposta verrà assegnato il punteggio corrispondente alla domanda, in fase di consegna. Se oltre metà dell'esercitazione è errata (NON si raggiunge un punteggio di almeno metà) verrà <i>sottratto 1 punto complessivo</i>.</p>
{
  infoEsercitazione.tipo === "ESAME" && (
    <>
    <br></br>
    <p><b>SIMULAZIONE:</b> se la simulazione è totalmente corretta, verranno assegnati <i>+2 punti</i> complessivi.</p>
    </>
  )
}
<br></br><p>Buon lavoro!</p>
        </>,

    confirmText: "Ok",

    style: "help"

  });

    }}


    title='Info'
>
    <span className="material-symbols-outlined">
        help
    </span>
</button>

          <button
    className="theme-toggle-btn"
    onClick={handleSaveAnswer}
    title='Salva esercizio'
>
    <span className="material-symbols-outlined">
        save
    </span>
</button>

          <button className="theme-toggle-btn" onClick={() => setTheme(t => t === 'dark' ? 'light' : 'dark')} title="Cambia tema">
            {theme === 'dark' ? (
              <span className="material-symbols-outlined">
        light_mode
    </span>
            ) : (
              <span className="material-symbols-outlined">
        dark_mode
    </span>
            )}
          </button>


<button
    className="theme-toggle-btn"
    onClick={() => {

  openModal({

    title: "Consegna esercitazione",

    content:
        <>
            <p>
                Vuoi davvero consegnare?
            </p>

            <p>
                Non sarà più modificabile.
            </p>
        </>,

    confirmText: "Consegna",

    cancelText: "Annulla",

    style: "warning",

    onConfirm: consegna

  });

    }}

    title='Consegna'
>
    <span className="material-symbols-outlined">
        send
    </span>
</button>

{infoEsercitazione.tipo !== "ESAME" && (
    <button
        className="theme-toggle-btn"
        onClick={() => setTutorOpen(true)}
        title="Chiedi all'AI"
        disabled={tutorOpen}
    >
        <span className="material-symbols-outlined">smart_toy</span>
    </button>
)}


          <UserProfile />
        </div>
      </header>

      {/* STRUTTURA DEL WORKSPACE */}
      <div className="workspace-wrapper" style={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
        
        {/* COMPONENTE: TABS IN ALTO */}
        <ExerciseTabs
          exercises={exercises}
          savedAnswers_={savedAnswers}
          currentIdx={currentIdx}
          onSelect={setCurrentIdx}
          onPrev={() => setCurrentIdx(idx => idx - 1)}
          onNext={() => setCurrentIdx(idx => idx + 1)}
        />

        {/* COMPONENTE: SCHEDA INFORMATIVA ESERCIZIO */}
<article className="card-text-exercise">
  <div className="exercise-header">
    <h1 className="exercise-title" id="exercise_title"><MathText html={activeExercise.titolo} /></h1>
    <div className="exercise-tags" id="exercise_tags">
      {activeExercise.tags && activeExercise.tags.map(tag => (
        <span key={tag} className="exercise-tag">{tag}</span>
      ))}
    </div>
  </div>
  
  {/* Se l'esercizio è di tipo 5 o 7 (domanda singola) o il testo contiene i tag grezzi [select]/[input],
      il testo viene mostrato nel pannello inferiore. Il testo del padre di un esercizio composito
      (contesto comune, immagini) va invece mostrato qui. */}
  {((activeExercise.id_tipo_domanda === 5 || activeExercise.id_tipo_domanda === 7) && !(activeExercise.figli && activeExercise.figli.length > 0))
    || /\[(select|input)\]/.test(activeExercise.testo || "") ? (
    <div className="exercise-description" style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>
      Completa il testo direttamente nel pannello inferiore inserendo o selezionando le opzioni mancanti.
    </div>
  ) : (
    <MathText html={activeExercise.testo} />
  )}
</article>

        {/* RENDERING DINAMICO DEI PANNELLI DI RISPOSTA IN BASE AL TIPO DOMANDA */}
        {activeExercise.figli && activeExercise.figli.length > 0 ? (
          <MultiQuestionPanel
            exercise={activeExercise}
            savedAnswers={savedAnswers[activeExercise.id] || {}}
            onChange={(idFiglio, value) =>
              handleUpdateAnswerState({
                ...(savedAnswers[activeExercise.id] || {}),
                [idFiglio]: value,
              })
            }
            onSave={handleSaveAnswer}
          />
        ) : (
          <>
            {activeExercise.id_tipo_domanda === 1 && (
              <CodePanel
                exercise={activeExercise}
                theme={theme}
                codeValue={savedAnswers[activeExercise.id]}
                onChange={handleUpdateAnswerState}
                onRunCode={handleRunCode}
                testResults={testResults}
              />
            )}

            {activeExercise.id_tipo_domanda === 2 && (
              <SingleChoicePanel
                exercise={activeExercise}
                selectedValue={savedAnswers[activeExercise.id]}
                onChange={handleUpdateAnswerState}
                onSave={handleSaveAnswer}
              />
            )}

            {activeExercise.id_tipo_domanda === 3 && (
              <MultipleChoicePanel
                exercise={activeExercise}
                selectedValues={savedAnswers[activeExercise.id]}
                onChange={handleUpdateAnswerState}
                onSave={handleSaveAnswer}
              />
            )}

            {(activeExercise.id_tipo_domanda === 4) && (
              <OpenAnswerPanel
                exercise={activeExercise}
                value={savedAnswers[activeExercise.id]}
                onChange={handleUpdateAnswerState}
                onSave={handleSaveAnswer}
              />
            )}

            {activeExercise.id_tipo_domanda === 5 && (
              <CompletionPanel
                exercise={activeExercise}
                selectedAnswers={savedAnswers[activeExercise.id]}
                onChange={handleUpdateAnswerState}
                onSave={handleSaveAnswer}
              />
            )}

            {activeExercise.id_tipo_domanda === 7 && (
              <SelectChoicePanel
                exercise={activeExercise}
                selectedValue={savedAnswers[activeExercise.id]}
                onChange={handleUpdateAnswerState}
                onSave={handleSaveAnswer}
              />
            )}
          </>
        )}


      </div>
    </div>

    {infoEsercitazione.tipo !== "ESAME" && (
      <AITutorPanel
        key={activeExercise.id}
        mode="esercitazione"
        idEsercitazione={idEsercitazione}
        idEsercizio={activeExercise.id}
        open={tutorOpen}
        onClose={() => setTutorOpen(false)}
      />
    )}

  </>
  );
}
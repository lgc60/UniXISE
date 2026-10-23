import React, { useState, useEffect, useRef } from 'react';
import { useContext } from "react";

import ExerciseTabs from '../components/ExerciseTabs.jsx';
import CodePanel from '../components/CodePanel.jsx';
import SingleChoicePanel from '../components/SingleChoicePanel.jsx';
import MultipleChoicePanel from '../components/MultipleChoicePanel.jsx';
import OpenAnswerPanel from '../components/OpenAnswerPanel.jsx';
import CompletionPanel from '../components/CompletionPanel.jsx';
import SelectChoicePanel from '../components/SelectChoicePanel.jsx';
import MultiQuestionPanel from '../components/MultiQuestionPanel.jsx';
import MathText from '../components/MathText.jsx';

// context
import ModalContext from "../../global_components/modal/ModalContext.jsx";
import TriggerNotificationContext from "../../global_components/triggerNotification/TriggerNotificationContext.jsx";

import UserProfile from "../../global_components/userProfile/UserProfile.jsx";


import Loader from "../../global_components/loader/Loader"

import AITutorPanel from "../components/AITutorPanel.jsx";
import "../components/AITutorPanel.css";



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
 * COMPONENTE MASTER / ENTRY POINT: App (Rev_WorkspacePage)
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

  // stato per i risultati dei test case salvati sul db
  const [savedTestResults, setSavedTestResults] = useState([]);


    // stato per i risultati dei test case salvati sul db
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

  // stato per il pannello del tutor AI (modalità revisione: Q&A libera
  // su tutta l'esercitazione, non è legato al singolo esercizio)
  const [tutorOpen, setTutorOpen] = useState(false)




    //#region GET INFO ESERCITAZIONE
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
    })
    .catch((err) => {
      console.error(err);
    });

}, []);
  //#endregion


  

//#region CARICAMENTO CORSO, ESERCIZI E PUNTEGGI

useEffect(() => {

  if (!idEsercitazione || !idCorso) {

    setErrorMsg(
      "Alcuni parametri nella query sono errati o mancanti"
    );

    setLoading(false);

    return;

  }

  setLoading(true);

  // get nome materia
  fetch('/api/materie/' + idCorso)
  .then(r => {
    if (!r.ok) throw new Error("Errore nel caricamento della materia.");
    return r.json();
  })
  .then(r => setNomeMateria(r["info_materia"]["nome_materia"]))
  .catch(e => console.error(e));


  // get esercizi
  fetch(`/api/esercitazioni/?id=${idEsercitazione}`)
  .then(res => {
    if (!res.ok) throw new Error("Errore nel caricamento dell'esercitazione.");
    return res.json();
  })
  .then(async eserciziStruttura => {
    const rispostaResponse = await fetch(`/api/revisione_esercitazione/punteggi/${idEsercitazione}`);
    if (!rispostaResponse.ok) throw new Error("Errore nel caricamento delle risposte.");
    
    const datiSalvati = await rispostaResponse.json();
    
    if (!Array.isArray(datiSalvati)) throw new Error("Formato dati risposte non valido.");


      const risposteMap = {};

      const answersMap = {};

      const testResultsMap = {};

      const correctAnswersMap = {};

      // Mappa figlio -> padre, per poter annidare le risposte dei compositi
      // sotto la chiave del container invece che come chiavi separate.
      const idFiglioToPadre = {};
      eserciziStruttura.forEach(ex => {
        if (ex.figli && ex.figli.length > 0) {
          answersMap[ex.id] = {};
          ex.figli.forEach(f => {
            idFiglioToPadre[f.id] = ex.id;
          });
        }
      });

      datiSalvati.forEach(item => {

  risposteMap[
    item.id_esercizio
  ] = item;

  const idPadre = idFiglioToPadre[item.id_esercizio];

  if (idPadre) {

    // Risposta di una sotto-domanda: va annidata sotto il container
    answersMap[idPadre] = {
      ...answersMap[idPadre],
      [item.id_esercizio]: item.risposta ? JSON.parse(item.risposta) : ""
    };

  } else if (!(answersMap[item.id_esercizio] && typeof answersMap[item.id_esercizio] === "object" && !Array.isArray(answersMap[item.id_esercizio]))) {

  answersMap[
    item.id_esercizio
  ] =
    item.risposta
      ? JSON.parse(
          item.risposta
        )
      : "";

  }

  testResultsMap[
    item.id_esercizio
  ] =
    item.esito_test_case
      ? JSON.parse(
          item.esito_test_case
        )
      : [];

  if (!correctAnswersMap[item.id_esercizio]) {
    correctAnswersMap[item.id_esercizio] = [];
  }

  if (item.id_corretta !== null && item.id_corretta !== undefined) {
    const idCorretta = String(item.id_corretta);

    if (!correctAnswersMap[item.id_esercizio].includes(idCorretta)) {
      correctAnswersMap[item.id_esercizio].push(idCorretta);
    }
  }

});

      setSavedAnswers(
        answersMap
      );

      setSavedTestResults(
        testResultsMap
      );

      const exercisesWithState =
        eserciziStruttura.map(ex => {

          const datiSalvatiEsercizio =
            risposteMap[
              ex.id
            ];

          let punteggio = null;

          let valutazione =
            "NON_VALUTABILE";

          if (
            datiSalvatiEsercizio
          ) {

            punteggio =
              datiSalvatiEsercizio.punteggio !== null
                ? Number(
                    datiSalvatiEsercizio.punteggio
                  )
                : null;

            valutazione =
              datiSalvatiEsercizio.valutazione ||
              "NON_VALUTABILE";

          }

          return {

            ...ex,

            punteggio:
              punteggio,

            valutazione:
              valutazione,

            correctAnswers:
    correctAnswersMap[ex.id] || [],

            figli: ex.figli
              ? ex.figli.map(f => {
                  const datiSalvatiFiglio = risposteMap[f.id];
                  const valutazioneFiglio = datiSalvatiFiglio?.valutazione || "NON_VALUTABILE";
                  return {
                    ...f,
                    correctAnswers: correctAnswersMap[f.id] || [],
                    punteggio: datiSalvatiFiglio?.punteggio !== null && datiSalvatiFiglio?.punteggio !== undefined
                      ? Number(datiSalvatiFiglio.punteggio)
                      : null,
                    valutazione: valutazioneFiglio,
                    isCorrect: valutazioneFiglio === "NON_VALUTABILE" ? null : valutazioneFiglio === "CORRETTA",
                  };
                })
              : ex.figli


          };

        });

      setExercises(
        exercisesWithState
      );

      setLoading(false);

    })
    .catch(err => {

      console.error(err);

      setErrorMsg(
        err.message
      );

      setLoading(false);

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





  if (loading || exercises.length === 0) {
  return <Loader />
}


// mostra la pagina solo se l'esercitazione è stata consegnata
if(!infoEsercitazione.consegnata || (Object.keys(infoEsercitazione).length === 0 && infoEsercitazione.constructor === Object)){
    window.location.href = '//error_page/index.html';
  }




  


  const activeExercise = exercises[currentIdx];


  

  //#region ASSEGNAMENTO CLASSE BANNER PER PUNTEGGI

  var feedback_banner_div = null
  switch (activeExercise?.valutazione) {
  case "CORRETTA":
    feedback_banner_div = (
      <div className="workspace-correct-bn" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <span className="material-symbols-outlined">check_circle</span>
        <span>Corretto! Punteggio: {(Number(activeExercise.punteggio)).toFixed(2)}</span>
      </div>
    );
    break;

  case "PARZIALMENTE_CORRETTA":
    feedback_banner_div = (
      <div className="workspace-pcorrect-bn" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <span className="material-symbols-outlined">warning</span>
        <span>Parzialmente Corretto. Punteggio: {(Number(activeExercise.punteggio)).toFixed(2)}</span>
      </div>
    );
    break;

  case "ERRATA":
    feedback_banner_div = (
      <div className="workspace-uncorrect-bn" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <span className="material-symbols-outlined">cancel</span>
        <span>Non Corretto. Punteggio: {(Number(activeExercise.punteggio)).toFixed(2)}</span>
      </div>
    );
    break;

  case "NON_VALUTABILE":
  default:
    feedback_banner_div = (
      <div className="workspace-neutral-bn" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <span className="material-symbols-outlined">help</span>
        <span>Esercizio non ancora valutato o vuoto.</span>
      </div>
    );
    break;
}
//#endregion

  return (
    <>
    <div className="workspace-body-layout" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      

      {/* NAVBAR DI TESTA */}
      <header className="navbar">
        <div className="nav-left">
          <a href={"../../course_page/?id=" + idCorso} className="back-link">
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
            <span className="active">Revisione</span>
          </div>
        </div>

        <div className="nav-right">
          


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
            onClick={() => setTutorOpen(true)}
            title="Chiedi all'AI"
            disabled={tutorOpen}
          >
            <span className="material-symbols-outlined">smart_toy</span>
          </button>

          <UserProfile />
        </div>
      </header>



<div className="banner-success"><span className="material-symbols-outlined">check_circle</span> Revisione {(infoEsercitazione.tipo === "ESAME") ? "simulazione" : "esercitazione"} {formattaData(infoEsercitazione.data_ora_inizio)}</div>



      {/* STRUTTURA DEL WORKSPACE */}
      <div className="workspace-wrapper" style={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
        
        {/* COMPONENTE: TABS IN ALTO */}
        <ExerciseTabs
          exercises={exercises}
          savedAnswers_={savedAnswers}
          currentIdx={currentIdx}
          onSelect={setCurrentIdx}
          rev={true}
          onPrev={() => setCurrentIdx(idx => idx - 1)}
          onNext={() => setCurrentIdx(idx => idx + 1)}
        />

        {/* COMPONENTE: SCHEDA INFORMATIVA ESERCIZIO */}
<article className="card-text-exercise">
  <div className="exercise-header">
    {feedback_banner_div}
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
            rev={true}
            correctAnswersMap={activeExercise.figli.reduce((acc, f) => {
              acc[f.id] = f.correctAnswers || [];
              return acc;
            }, {})}
          />
        ) : (
          <>
        {activeExercise.id_tipo_domanda === 1 && (
          <CodePanel
            exercise={activeExercise}
            theme={theme}
            codeValue={savedAnswers[activeExercise.id]}
            testResults={testResults}
            rev={true}
          />
        )
      }

        {activeExercise.id_tipo_domanda === 2 && (
          <SingleChoicePanel
            exercise={activeExercise}
            selectedValue={savedAnswers[activeExercise.id]}
            rev={true}
            correctAnswers={activeExercise.correctAnswers}
          />
        )}

        {activeExercise.id_tipo_domanda === 3 && (
          <MultipleChoicePanel
            exercise={activeExercise}
            selectedValues={savedAnswers[activeExercise.id]}
            rev={true}
            correctAnswers={activeExercise.correctAnswers}
          />
        )}

        {(activeExercise.id_tipo_domanda === 4) && (
          <OpenAnswerPanel
            exercise={activeExercise}
            value={savedAnswers[activeExercise.id]}
            rev={true}
          />
        )}

        {/* Gestione esercizi di tipo COMPLETAMENTO */}
{activeExercise.id_tipo_domanda === 5 && (
  <CompletionPanel
    exercise={activeExercise}
    selectedAnswers={savedAnswers[activeExercise.id]}
            rev={true}
            isCorrect={activeExercise.valutazione === "NON_VALUTABILE" ? null : activeExercise.valutazione === "CORRETTA"}
  />
)}



{activeExercise.id_tipo_domanda === 7 && (
  <SelectChoicePanel
    exercise={activeExercise}
    selectedValue={savedAnswers[activeExercise.id]}
            rev={true}
            isCorrect={activeExercise.valutazione === "NON_VALUTABILE" ? null : activeExercise.valutazione === "CORRETTA"}
  />
)}
          </>
        )}


      </div>
    </div>

    <AITutorPanel
      key={idEsercitazione}
      mode="revisione"
      idEsercitazione={idEsercitazione}
      open={tutorOpen}
      onClose={() => setTutorOpen(false)}
    />

  </>
  );
}


function formattaData(datetime) {

    const data = new Date(datetime);

    const giorno = String(data.getDate()).padStart(2, '0');
    const mese = String(data.getMonth() + 1).padStart(2, '0');
    const anno = data.getFullYear();

    const ore = String(data.getHours()).padStart(2, '0');
    const minuti = String(data.getMinutes()).padStart(2, '0');

    return `${giorno}/${mese}/${anno}, ${ore}:${minuti}`;
}
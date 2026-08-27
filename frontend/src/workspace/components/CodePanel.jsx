import React, { useState, useEffect, useRef } from 'react';
// import per il componente react per monaco editor
import Editor from '@monaco-editor/react';



/**
 * COMPONENTE: Pannello Codice (Monaco Editor + Console/Test Cases)
 */
export default function CodePanel({ exercise, theme, codeValue, onChange, onRunCode, testResults, rev = false }) {
  
  // tab per console | test case
  const [activeTab, setActiveTab] = useState("console");

  const [isRunning, setIsRunning] = useState(false);

  
  const language = exercise.lang;



  //#region TEST CASE ED ESECUZIONE

// get dei test case
const [testCase, setTestCase] = useState([]);

useEffect(() => {

    fetch(
        "/api/testcase?idEsercizio=" +
        exercise.id
    )
    .then(res => res.json())
    .then(tc => setTestCase(tc));

}, [exercise.id]);



// get dei risultati dell'esecuzione del codice

const [testRes, setTestRes] = useState([])
const [execError, setExecError] = useState(null)

useEffect(() => {
  if (Array.isArray(testResults)) {
    setTestRes(testResults);
    setExecError(null);
  } else {
    // il server ha risposto con { error: "..." } invece che con un array
    setTestRes([]);
    setExecError(testResults?.error || "Errore durante l'esecuzione del codice.");
  }
  setIsRunning(false);
}, [testResults]);



//#endregion




  return (
    <section className="workspace-row">
      <div className="editor-container-card">
        <div className="editor-header">
          <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
          </svg>
          Editor di codice
        </div>
        
        {/* COMPONENTE PER MONACO EDITOR */}
   <Editor
  height="450px"
  language={language || "javascript"}
  value={codeValue}
  theme={theme === "light" ? "light" : "vs-dark"}
  onChange={(value) => onChange(value || "")}
  options={{
    fontSize: 14,
    fontFamily: "Fira Code, monospace",
    minimap: {
      enabled: false
    },
    automaticLayout: true,
    readOnly: rev
  }}
/>
<div className="editor-controls">
  {
            // se la revisione non è attivata, attiva il bottone per esecuzione codice
            (!rev) && (
            <button
  className="btn-run"
  disabled={isRunning}
  onClick={() => {
    setActiveTab('console');
    setIsRunning(true);
    onRunCode();
  }}
>
            {isRunning ? (
  <>
    <span className="spinner"></span>
    Esecuzione...
  </>
) : (
  <>
    <svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24">
      <path d="M8 5v14l11-7z" />
    </svg>
    Esegui Codice
  </>
)}
          </button>)
          }
          
        </div>
      </div>

      <div className="feedback-container-card">
        <nav className="tabs-nav">
          <button
            className={`tab-button ${activeTab === 'console' ? 'active' : ''}`}
            onClick={() => setActiveTab('console')}
          >
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                        </svg>
            Risultato esecuzione
          </button>
          {
            // se la revisione è attivata, non mostrare test case
            rev ? (<></>) : (
              <button
            className={`tab-button ${activeTab === 'testcases' ? 'active' : ''}`}
            onClick={() => setActiveTab('testcases')}
          >
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"></path>
                        </svg>
            Test case
          </button>
            )
          }
        </nav>

        <div className="tabs-content">
          {activeTab === 'console' ? (
            <div className="console-output">
              
              {
                execError ? (
                  <div className='risposta_exec_tc'>
                    ERRORE: {execError}
                  </div>
                ) : (testRes.length === 0) ? (
                  <>In attesa di esecuzione...</>
                ) : (
                  testRes.map((item, idx) => (

                  <div className='risposta_exec_tc' key={item.id}>
                  TEST CASE {idx+1}: {item["titolo"]} <br></br>
                  STATO: {((item["passato"]) ? "SUPERATO" : "NON SUPERATO")} <br></br>
                  {(!item["passato"]) && 
                  (
                    <>
                    ERRORE: {item["risultato"]} <br></br>
                    </>
                  )
                  } <br></br>
                  
                  </div>
                  ))
                )
              }
              
            </div>
          ) : (
            <div className="testcase-list">
              {
                testCase.map((item) => (
                  
                  <div className="testcase-item" key={item.id}>
                                <div className="testcase-info">
                                    <span className="testcase-title">{item.nome_test}</span>
                                    {
                                      (item.visibile === 1) ? <span className="testcase-desc">{item.codice_test}</span>
                                       : <i>Non visibile</i>
                                    }
                                </div>
                            </div>
                            
                  ))
              }
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
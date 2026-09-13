import React, { useState, useEffect, useContext } from "react";
import ModalContext from "../global_components/modal/ModalContext";
import TriggerNotificationContext from "../global_components/triggerNotification/TriggerNotificationContext";
import ModalTagsContent from "./components/ModalTagsContent";
import MathText from "../workspace/components/MathText"

import UserProfile from "../global_components/userProfile/UserProfile";
import Loader from "../global_components/loader/Loader"

import { Helmet } from 'react-helmet-async'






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






export default function App() {
  // Uso dei contesti globali predefiniti
  const { openModal } = useContext(ModalContext);
  const { triggerNotification } = useContext(TriggerNotificationContext);

  // Stati della pagina
  const [idCorso, setIdCorso] = useState(null); // id corso
  const [materia, setMateria] = useState(null) // info materia, responsabili del corso da mostrare nel banner


  // statistiche corso da mostrare nel banner
  const [statCorso, setStatCorso] = useState(null) // statistiche corso da mostrare nel banner

  
  
  // risorse utili materia
  const [risorseCorso, setRisorseCorso] = useState([])



  const [availableTagsExercise, setAvailableTagsExercise] = useState(null); // esercizi pubblici
  const [availableTagsExam, setAvailableTagsExam] = useState(null); // esercizi esame


  // stato per mostrare esercitazioni non completate
  const [esercitazioniLista, setEsercitazioniLista] = useState(null)

  //stato per cambio tema
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'dark');



  // Recupera l'ID corso dai parametri dell'URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("id") || "";
    setIdCorso(id);
  }, []);



  // stato per controllo se una simulazione oggi è già stato eseguita
  const [esameFatto, setEsameFatto] = useState(false)


  // durata in minuti per esercizio -- SIMULAZIONE
  const [durataPerEs, setDurataPerEs] = useState(0)





  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if(idCorso!==null && materia!==null && statCorso!==null && availableTagsExam!==null && availableTagsExercise!==null && esercitazioniLista!==null) setLoading(false)
  }, [idCorso, materia, statCorso, availableTagsExam, availableTagsExercise, esercitazioniLista])





  //#region Fetch informazioni corso (materia e statistiche), e tag pubblici e d'esame, simulazione già fatta

useEffect(() => {
    if (!idCorso) return;


  // recupero statistiche del corso
  fetch(`/api/materie/${idCorso}/count_tags_exercises`)
      .then((r) => r.json())
      .then((statcorso) => {
        setStatCorso({
          q_tags: statcorso.q_tags,
          q_esercizi_non_esame: statcorso.q_esercizi_non_esame,
          q_esercizi_esame: statcorso.q_esercizi_esame
        });
      })
      .catch((err) => console.error("Errore nel recupero delle statistiche:", err));



  // Recupera informazioni materia e responsabili
    fetch(`/api/materie/${idCorso}`)
      .then((r) => r.json())
      .then((corso) => {
        setMateria(
          {
            info_materia: corso.info_materia,
            responsabili_materia: corso.elenco_responsabili
      });
      })
      .catch((err) => console.error("Errore nel recupero della materia:", err));




      // Recupera risorse materia
    fetch(`/api/materie/risorse_corso/${idCorso}`)
      .then((r) => r.json())
      .then((res) => {
        setRisorseCorso(res)
      })
      .catch((err) => console.error("Errore nel recupero delle risorse della materia:", err));





      // Recupera informazioni se l'esame oggi è già stato fatto
    fetch(`/api/simulazioni_esami/esame_fatto_oggi/${idCorso}`)
      .then((r) => r.json())
      .then(data => setEsameFatto(data))
      .catch((err) => console.error("Errore nel recupero delle informazioni se la simulazione odierna è già stata fatta:", err));


      // Recupera durata per esercizio per simulazione
    fetch(`/api/simulazioni_esami/durata_per_esercizio/${idCorso}`)
      .then((r) => r.json())
      .then(data => setDurataPerEs(data.minuti_per_es_simulazione))
      .catch((err) => console.error("Errore nel recupero delle informazioni per la durata dell'esercizio per la simulazione d'esame:", err));




      // Recupera tag associati (ESERCIZI PUBBLICI)
    fetch(`/api/materie/${idCorso}/PUBBLICO/tags`)
      .then((r) => r.json())
      .then((tags) => {
        const parsedTags = tags.map((tag) => ({
          id: tag.id,
          nome_tag: tag.nome_tag,
          q_esercizi: tag.quantita_esercizi
        }));
        setAvailableTagsExercise(parsedTags);
      })
      .catch((err) => console.error("Errore nel recupero dei tag di esercitazione:", err));


      // Recupera tag associati (ESERCIZI D'ESAME)
    fetch(`/api/materie/${idCorso}/ESAME/tags`)
      .then((r) => r.json())
      .then((tags) => {
        const parsedTags = tags.map((tag) => ({
          id: tag.id,
          nome_tag: tag.nome_tag,
          q_esercizi: tag.quantita_esercizi
        }));
        setAvailableTagsExam(parsedTags);
      })
      .catch((err) => console.error("Errore nel recupero dei tag d'esame:", err));




}, [idCorso])
  
  //#endregion




  // Gestione dinamica del tema dark/light
    useEffect(() => {
      document.documentElement.setAttribute('data-theme', theme);
      localStorage.setItem('theme', theme);
    }, [theme]);




  // Funzione per inviare i dati dell'esercitazione personalizzata
  const handleGenerate = (selectedTagsMap, tipo) => {

    const payload = {
      idMateria: materia.info_materia.id,
      tags: [],
      durataPerEsercizio: durataPerEs
    }

    selectedTagsMap.forEach((qty, tagId) => {
      payload.tags.push({
        tag: tagId,
        quantita: qty
      });
    });

    if(tipo === "PUBBLICO"){

      fetch("/api/esercitazioni/PUBBLICO", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    })
      .then(async (r) => {
      const data = await r.json();
      
      // Verifica se il server ha risposto con uno stato di errore (es. 400, 500)
      if (!r.ok) {
        throw new Error(
          data.errore || "Errore durante la generazione dell'esercitazione"
        );
      }

      return data;
    })
.then((data) => {
        triggerNotification(
          "Esercitazione generata",
          "La tua esercitazione personalizzata è pronta.",
          "success"
        );

        window.location.href = `../workspace/?id=${data.idEsercitazione}&idcorso=${materia.info_materia.id}`;
      })
      .catch((err) => {
        console.error(err);
        triggerNotification(
          "Errore di creazione",
          "Impossibile generare l'esercitazione in questo momento.",
          "error"
        );
      });

    } else if (tipo === "ESAME"){

      fetch("/api/simulazioni_esami/ESAME", {
  method: "POST",
  headers: {
    "Content-Type": "application/json"
  },
  body: JSON.stringify(payload)
})
  .then(async (r) => {
    const data = await r.json();

    if (!r.ok) {
      throw new Error(
        data.errore || "Errore durante la generazione della simulazione"
      );
    }

    return data;
  })
  .then((data) => {
    triggerNotification(
      "Simulazione generata",
      "La tua simulazione è pronta.",
      "success"
    );

    window.location.href = `../workspace/?id=${data.idEsercitazione}&idcorso=${materia.info_materia.id}`;
  })
  .catch((err) => {
    console.error(err);
    triggerNotification(
      "Errore di creazione",
      err.message,  
      "error"
    );
  });

    } else {
      triggerNotification(
          "Errore di creazione",
          "Specificare un tipo coerente.",
          "error"
        );
    }



  };



  //#region APERTURA MODAL CON SELEZIONE TAG (PUBBLICI E D'ESAME)


/* COSTRUZIONE MAPPA ESERCIZI-TAG ESERCITAZIONE */
  const showTagsModal = (currentMap) => {

    openModal({
      title: "Filtra argomenti esercitazione",
      content: (
        <ModalTagsContent
          max_esercizi_tot={materia.info_materia.max_esercizi_esercitazione}
          availableTags={availableTagsExercise}
          selectedTagsMap={currentMap}
          onChange={(newMap) => showTagsModal(newMap)}
          triggerNotification={triggerNotification}
        />
      ),
      confirmText: "Genera Esercitazione",
      cancelText: "Annulla",
      style: "primary",
      onConfirm: () => {
        const totalEsercizi = [...currentMap.values()].reduce((sum, value) => sum + value, 0);
        if (currentMap.size === 0) {
          triggerNotification(
            "Seleziona Argomenti",
            "Scegli almeno un tag prima di procedere.",
            "warning"
          );
          return;
        } else if (totalEsercizi > materia.info_materia.max_esercizi_esercitazione) {
          triggerNotification(
            "Troppi esercizi",
            "Devi scegliere massimo " + materia.info_materia.max_esercizi_esercitazione + " esercizi per continuare.",
            "warning"
          );
          return;
        }
        handleGenerate(currentMap, "PUBBLICO");
      },
      max_width: "80%"
    });
  };



/* COSTRUZIONE MAPPA ESERCIZI-TAG ESAME */
  const showTagsModal_Exam = (currentMap) => { 

    // se oggi è già stata fatta una simulazione, non permettere di farne un'altra
    if(esameFatto) {
      triggerNotification(
        "Simulazione già eseguita",
        "E' già stata eseguita una simulazione oggi. Riprova domani.",
        "error"
      );
      return
    }

    openModal({
      title: "Filtra argomenti esame",
      content: (
        <ModalTagsContent
          exam={true}
          max_esercizi_tot={materia.info_materia.max_esercizi_esame}
          availableTags={availableTagsExam}
          selectedTagsMap={currentMap}
          onChange={(newMap) => showTagsModal_Exam(newMap)}
          triggerNotification={triggerNotification}
        />
      ),
      confirmText: "Avvia esame",
      cancelText: "Annulla",
      onConfirm: () => {
        const totalEsercizi = [...currentMap.values()].reduce((sum, value) => sum + value, 0);
        if (currentMap.size === 0) {
          triggerNotification(
            "Seleziona Argomenti",
            "Scegli almeno un tag prima di procedere.",
            "warning"
          );
          return;
        } else if (totalEsercizi > materia.info_materia.max_esercizi_esame) {
          triggerNotification(
            "Troppi esercizi",
            "Devi scegliere massimo " + materia.info_materia.max_esercizi_esame + " esercizi per continuare.",
            "warning"
          );
          return;
        }
        
        setTimeout(() => {
          showExamAlertModal(currentMap);
        }, 50);

        return "preventClose"
      },
      max_width: "80%"
    });
  };




/* AVVISO ESAME */
  const showExamAlertModal = (currentMap) => {
    openModal({
      title: "Esame",
      content: (
        <p>Un esame è composto da un massimo di 4 esercizi. Per ogni esercizio, verranno assegnati <b>{durataPerEs} minuti</b>. Al termine dello scadere del timer, l'esame verrà <b>automaticamente consegnato</b>. Se non vengono salvate le modifiche, l'esame verrà consegnato vuoto. E' comunque possibile spostarsi tra gli esercizie uscire lasciando l'esame in bozza, ma il tempo continuerà a scorrere.</p>
      ),
      confirmText: <><span className="material-symbols-outlined">timer_play</span> Avvia esame</>,
      cancelText: "Annulla",
      style: "warning",
      onConfirm: () => {
        handleGenerate(currentMap, "ESAME");
      }
    });
  };





  const handleOpenTagsModal = () => {

    showTagsModal(new Map());
  };


  const handleOpenTagsModal_Exam = () => {
    // Inizializza una nuova mappa vuota all'apertura del modal
    showTagsModal_Exam(new Map());
  };

//#endregion




//#region Recupero lista esercitazioni (consegnate e non)
useEffect(() => {

  if (!materia?.info_materia?.id) return;

  fetch(
    '/api/materie/esercitazioni_lista?idMateria=' + materia.info_materia.id
  )
    .then(res => res.json())
    .then(data => {
      setEsercitazioniLista(data);
    });

}, [materia?.info_materia?.id]);
//#endregion


if (loading) return <Loader />


  return (
    <>
    <Helmet>
        <title>{`UniXISE - ${materia?.info_materia?.nome_materia || ''}`}</title>
      </Helmet>

      {/* SIDEBAR DI NAVIGAZIONE COMPLETA */}
      <aside className="sidebar">
        <img className="sidebar-brand" />
        
        <ul className="sidebar-menu">
          <li className="menu-item active">
            <a href="">
              <span className="material-symbols-outlined">exercise</span>
              <span>Esercitazioni</span>
            </a>
          </li>
          <li className="menu-item">
            <a href={"classification/?id="+idCorso}>
              <span className="material-symbols-outlined">workspace_premium</span>
              <span>Classifica del corso</span>
            </a>
          </li>
        </ul>
        
      </aside>

      {/* PORTALE DI CONTENUTO PRINCIPALE */}
      <main className="main-content">
        {/* NAVBAR DI TESTA */}
        <header className="navbar">
          <div className="nav-left">
            <a href="../home/" className="back-link">
              <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"/>
              </svg>
              Torna ai Corsi
            </a>
            <div className="breadcrumbs">
              <span>Corsi</span>
              <span>/</span>
              <span className="active" id="course_title">{materia.info_materia.nome_materia || "mat_ERR_name"}</span>
            </div>
          </div>

          <div className="nav-right">
            {/* Interruttore del Tema */}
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

            <UserProfile />
          </div>
        </header>

        {/* AREA CORPO DEL CORSO */}
        <div className="course-layout">
          {/* Banner di Intestazione della Materia */}
          <div className="welcome-banner">
            <div className="welcome-text">
              <h1 style={{ fontSize: "2.2rem", fontWeight: 800 }} id="course_title2">{materia.info_materia.nome_materia || "mat_ERR_name"}</h1>
              <p style={{fontStyle: 'italic'}} dangerouslySetInnerHTML={{ 
    __html: materia.info_materia.descrizione 
  }} />
              <p>
                {
                  materia.responsabili_materia.map((item, i) => (
                    <>
                    <br></br>
                    <span key={i}>{item.nome + " " + item.cognome}</span>
                    </>
                  ))
                }
                </p>
            </div>
            <div className="stats-badge-container">
              <div className="stat-badge">
                <span className="stat-number">{statCorso.q_tags}</span>
                <span className="stat-label">Tag</span>
              </div>
              <div className="stat-badge">
                <span className="stat-number">{statCorso.q_esercizi_esame}</span>
                <span className="stat-label">Esercizi d'esame</span>
              </div>
              <div className="stat-badge">
                <span className="stat-number">{statCorso.q_esercizi_non_esame}</span>
                <span className="stat-label">Esercizi di allenamento</span>
              </div>
            </div>
          </div>

          {/* Griglia Principale a Due Colonne */}
          <div className="course-grid">
            {/* COLONNA SINISTRA: ESERCITAZIONI ED ESAMI */}
            <div style={{ display: "flex", flexDirection: "column", gap: "40px" }}>
              {/* Sezione Esercitazioni */}
              <section className="course-section">
                <div className="section-header">
                  <h2 className="section-title">Le mie esercitazioni</h2>
                </div>



                {/* ESERCITAZIONI LISTA */}
                <div className="exercise-list">

                  {
                    ((esercitazioniLista.filter(item => item.tipo==="ESERCITAZIONE").length === 0)) ? (<p>Nessuna esercitazione disponibile. Eseguine una ora.</p>) :

                    esercitazioniLista.map((item, index) => {
                      // Verifichiamo se la scadenza è passata (se il valore esiste)
                 const isEsercitazione = (item.tipo === "ESAME") ? false : true

                  if(!isEsercitazione) return null

                   return (
                   <div key={index} className="exercise-row-item">
                    <div className="exercise-meta">
                      <span className="exercise-meta-title">Esercitazione {formattaData(item.data_ora_inizio)}</span>
                      <div className="exercise-meta-tags">
                        <span className="tab-badge success"></span>
                        {
                          item["tags"].map((tag, index) => (
                            <span key={index} className="exercise-tag" style={{ backgroundColor: "var(--primary-light)", color: "var(--primary)", padding: "2px 10px", borderRadius: "50px", fontSize: "0.7rem", fontWeight: 700 }}>{tag}</span>
                          ))
                        }
                       </div>
                    </div>
                    {
                      (item.consegnata === 1) ? (
                        <a className="btn btn-outline" href={"../workspace/rev/?idcorso=" + materia.info_materia.id + "&id=" + item.id}>Revisione</a>
                      ) : (
                        <a className="btn btn-primary" href={"../workspace/?idcorso=" + materia.info_materia.id + "&id=" + item.id}>Riapri Workspace</a>
                      )
                    }
                  </div>
                  )
                    })
                  }


                </div>
              </section>




              {/* Sezione Esami / Prove attive */}
              <section className="course-section">
                <div className="section-header">
                  <h2 className="section-title">Le mie simulazioni</h2>
                </div>
                


                {
                  ((esercitazioniLista.filter(item => item.tipo==="ESAME").length === 0)) ? (<p>Nessuna simulazione disponibile. Eseguine una ora.</p>) :

                    esercitazioniLista.map((item, index) => {
                      
                      // Verifichiamo se la scadenza è passata (se il valore esiste)
                 const scadenzaPassata = item.data_ora_scadenza_revisione 
                      ? new Date(item.data_ora_scadenza_revisione) < new Date() 
                      : false;

                  const isEsame = (item.tipo === "ESAME") ? true : false

                  if(scadenzaPassata || !isEsame) return null

                   return (


                    <div className={`exam-status-card ${item.consegnata === 1 ? 'active' : ''}`} style={{ marginBottom: "16px" }} key={index}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "16px" }}>
                    <div>
                      <h3 style={{ fontSize: "1.15rem", fontWeight: 800, marginBottom: "6px" }}>Simulazione {formattaData(item.data_ora_inizio)}</h3>
                      <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>

                        {item.consegnata === 0 && (
  <>
    Scadenza della prova <b>{formattaData(item.data_ora_scadenza)}</b> •{" "}
  </>
)}
Disponibile fino a: {formattaData(item.data_ora_scadenza_revisione)}
                        </p>
                    </div>
                  </div>
                  <div className="exercise-meta-tags">
                        <span className="tab-badge success"></span>
                        {
                          item["tags"].map((tag, index) => (
                            <span key={index} className="exercise-tag" style={{ backgroundColor: "var(--primary-light)", color: "var(--primary)", padding: "2px 10px", borderRadius: "50px", fontSize: "0.7rem", fontWeight: 700 }}>{tag}</span>
                          ))
                        }
                       </div>
                  <div style={{ borderTop: "1px solid var(--border-color)", paddingTop: "16px", display: "flex", justifyContent: "flex-end" }}>
                    {
                      (item.consegnata === 1) ? (
                        <a className="btn btn-outline" href={"../workspace/rev/?idcorso=" + materia.info_materia.id + "&id=" + item.id}>Revisione</a>
                      ) : (
                        <a className="btn btn-primary" href={"../workspace/?idcorso=" + materia.info_materia.id + "&id=" + item.id}>Riapri Workspace</a>
                      )
                    }
                  </div>
                </div>

                  )
                    })
                  }


              </section>
            </div>

            {/* COLONNA DESTRA: STRUMENTI & CREATORE DINAMICO */}
            <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
              {/* Widget Sidebar: Esercitazione Dinamica con Tag */}
              <div className="sidebar-widget">
                <h3 className="widget-title">Esercitazioni</h3>
                <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", lineHeight: 1.6 }}>
                  Genera un set di esercizi filtrando gli argomenti che desideri.
                </p>
                <button className="btn btn-primary" onClick={handleOpenTagsModal} style={{ width: "100%", padding: "12px" }}>
                  <span className="material-symbols-outlined">filter_alt</span>
                  Esercitazione
                </button>

                <button className="btn btn-danger" onClick={handleOpenTagsModal_Exam} style={{ width: "100%", padding: "12px" }}>
                  <span className="material-symbols-outlined">timer</span>
                  Simulazione d'esame
                </button>
              </div>

              { /* Widget RISORSE UTILI Corso */ }
              <div className="sidebar-widget" style={{ backgroundColor: "var(--bg-primary)", borderStyle: "dashed" }}>
                <h3 className="widget-title" style={{ fontSize: "1rem" }}>Risorse Utili</h3>
                <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: "12px", fontSize: "0.85rem", padding: 0, margin: 0 }}>
       
                    {
                      (risorseCorso.length === 0) ? <i>Nessuna risorsa al momento</i> :
                      risorseCorso.map((item, index) => (
                          <li key={index}>
                            <a href="#" style={{ color: "var(--primary)", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: "6px" }} onClick={ () =>
                              openModal({
      title: item.titolo,
      content: (
        <MathText html={item.contenuto} />
      ),
      confirmText: "Ok",
      max_width: "80%"
    })
                            }>
                      <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"/>
                      </svg>
                      {item.titolo}
                    </a>
                    </li>
                      ))
                    }
                  
                </ul>
              </div>
              

            </div>
          </div>
        </div>
      </main>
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
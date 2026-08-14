import React, { useState, useEffect, useContext } from "react";
import ModalContext from "../../global_components/modal/ModalContext";
import TriggerNotificationContext from "../../global_components/triggerNotification/TriggerNotificationContext";

import UserProfile, {getUserInfo} from "../../global_components/userProfile/UserProfile";
import Loader from "../../global_components/loader/Loader"

import { Helmet } from 'react-helmet-async'



// Sovrascrive temporaneamente il fetch nativo
const originalFetch = window.fetch;

window.fetch = async (...args) => {
  const response = await originalFetch(...args);
  
  // Se il server risponde 401 (Non Autorizzato/Sessione scaduta)
  if (response.status === 401) {
    // Reindirizza subito al login
    window.location.href = "/src/login_page/"; 
  }
  
  return response;
};



export default function App() {

const { openModal } = useContext(ModalContext);
  const { triggerNotification } = useContext(TriggerNotificationContext);



  // Stato per id corso e caricamento dati
  const [idCorso, setIdCorso] = useState("");
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'dark');
  const [user, setUser] = useState(null);
  const [statGen, setStatGen] = useState(null);
  const [statUtente, setStatUtente] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);

  const [materia, setMateria] = useState({
    info_materia: {},
    responsabili_materia: []
  });




  // 1. Recupera l'ID corso dai parametri dell'URL al caricamento della pagina
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("id") || "";
    setIdCorso(id);
  }, []);





  // 2. Gestione dinamica del tema dark/light
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);





  // 3. Esegui le fetch SOLO quando idCorso è stato estratto ed è disponibile
  useEffect(() => {
    if (!idCorso) return; // Blocca le chiamate se idCorso è ancora vuoto

    setLoading(true);

    getUserInfo().then(u => setUser(u));

    fetch(`/api/materie/stats/${idCorso}`)
      .then(response => {
        if (!response.ok) throw new Error("Errore nel recupero delle statistiche generali");
        return response.json();
      })
      .then(data => setStatGen(data))
      .catch(err => console.error(err));

    fetch(`/api/utenti/stat_utente/${idCorso}`)
      .then(response => {
        if (!response.ok) throw new Error("Errore nel recupero delle statistiche utente");
        return response.json();
      })
      .then(data => setStatUtente(data))
      .catch(err => console.error(err));

    fetch(`/api/materie/${idCorso}`)
      .then(response => {
        if (!response.ok) throw new Error("Errore nel recupero della materia");
        return response.json();
      })
      .then(corso => {
        setMateria({
          info_materia: corso.info_materia || {},
          responsabili_materia: corso.elenco_responsabili || []
        });
      })
      .catch(err => console.error(err));
      
  }, [idCorso]); // <--- Ricarica quando idCorso cambia




  // 4. Controlla lo stato di caricamento complessivo
  useEffect(() => {
    if (statGen && user && statUtente && materia.info_materia?.nome_materia) {
      setLoading(false);
    }
  }, [statGen, user, statUtente, materia]);

  if (loading) return <Loader />;






  const openStoricoTable = () => {
    openModal({
      title: "Storico personale punteggi",
      content: (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Evento</th>
              <th>Punti</th>
              <th>Data operazione</th>
            </tr>
          </thead>
          <tbody>
            {statUtente?.punti?.storico?.map((item, index) => (
              <tr key={index}>
                <td>{item.denominazione_evento}</td>
                <td style={item.tipo === "AGGIUNTA" ? { color: 'green', fontWeight: '900' } : { color: 'red', fontWeight: '900' }}>
                  {item.tipo === "AGGIUNTA" ? "+" + item.punti : "-" + item.punti}
                </td>
                <td>{formattaData_OnlyData(item.data_ora_operazione)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ),
      confirmText: "Ok",
      cancelText: "Annulla",
      style: "primary",
      max_width: "90%"
    });
  };



  return (
    <>
    <Helmet>
            <title>{`UniXISE - ${materia?.info_materia?.nome_materia || ''} - Classifiche`}</title>
          </Helmet>

      {/* --- SIDEBAR DI NAVIGAZIONE --- */}
      <aside className="sidebar">
        <img className="sidebar-brand" />
        <ul className="sidebar-menu">
          <li className="menu-item">
            <a href={"../?id="+idCorso}>
              <span className="material-symbols-outlined">exercise</span>
              <span>Esercitazioni</span>
            </a>
          </li>
          <li className="menu-item active">
            <a href="#">
              <span class="material-symbols-outlined">workspace_premium</span>
              <span>Classifica del corso</span>
            </a>
          </li>
        </ul>
        
      </aside>

      {/* --- CORPO PRINCIPALE --- */}
      <main className="main-content">
        
        {/* Navbar */}
        <header className="navbar">
          <div className="nav-left">
            <a href="../../home/" className="back-link">
              <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"/>
              </svg>
              Torna ai Corsi
            </a>
            <div className="breadcrumbs">
              <span>Corsi</span>
              <span>/</span>
              <span className="active">{materia.info_materia.nome_materia || "mat_ERR_name"}</span>
              <span>/</span>
              <span className="active">Classifica {materia.info_materia.nome_materia || "mat_ERR_name"}</span>
            
            </div>
          </div>

          <div className="nav-right">
            <button className="theme-toggle-btn" onClick={() => setTheme(t => t === 'dark' ? 'light' : 'dark')} title="Cambia tema">
            {theme === 'dark' ? (
              <span className="material-symbols-outlined">light_mode</span>
            ) : (
              <span className="material-symbols-outlined">dark_mode</span>
            )}
          </button>

            <UserProfile />
          </div>
        </header>

        {/* Contenuti */}
        <div className="dashboard-body">
            
          

                <div className="admin-table-card" style={{width:"100%"}}>
                        <div className="admin-toolbar">
                            <div className="admin-search">
        <input 
        type="text" 
        className="form-input" 
        placeholder="Cerca utente..." 
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)} // Aggiorna lo stato quando l'utente digita
      />
                            </div><br></br>
                            <div className="admin-actions">
                                <button className="btn btn-primary" onClick={openStoricoTable}>Vedi storico personale</button>
                            </div>
                        </div><br></br>
                        
                        <table className="admin-table">
                            <thead>
                                <tr>
                                    <th>#</th>
                                    <th>Nome</th>
                                    <th>Esercitazioni</th>
                                    <th>Simulazioni</th>
                                    <th>Punti</th>
                                </tr>
                            </thead>
                            <tbody>
                                {
                                  statGen
                                      // Filtriamo l'array prima del map (ignorando maiuscole e minuscole)
                                     .filter((item) => 
                                       item.nome.toLowerCase().includes(searchTerm.toLowerCase())
                                      )
                                  .map((item, index) => (
                                    <tr className={(item.id_utente === user.id) ? "myplace" : ""} key={index}>
                                    <td>{item.posizione_classifica}</td>
                                    <td>{item.nome}</td>
                                    <td>{item.numero_esercitazioni}</td>
                                    <td>{item.numero_simulazioni}</td>
                                    <td>{item.punti.saldo}</td>
                                    </tr>
                                  ))
                                }
                            </tbody>
                        </table>
                    </div>
          

        </div>
      </main>

    </>
  );
}



function formattaData_OnlyData(datetime) {

    const data = new Date(datetime);

    const giorno = String(data.getDate()).padStart(2, '0');
    const mese = String(data.getMonth() + 1).padStart(2, '0');
    const anno = data.getFullYear();

    return `${giorno}/${mese}/${anno}`;
}
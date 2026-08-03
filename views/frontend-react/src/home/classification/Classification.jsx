import React, { useState, useEffect, useContext } from "react";
import ModalContext from "../../global_components/modal/ModalContext";
import TriggerNotificationContext from "../../global_components/triggerNotification/TriggerNotificationContext";

import UserProfile, {getUserInfo} from "../../global_components/userProfile/UserProfile";
import Loader from "../../global_components/loader/Loader"



// Sovrascrive temporaneamente il fetch nativo
const originalFetch = window.fetch;

window.fetch = async (...args) => {
  const response = await originalFetch(...args);
  
  // Se il server risponde 401 (Non Autorizzato/Sessione scaduta)
  if (response.status === 401) {
    // Reindirizza subito al login
    window.location.href = "src/login_page/"; 
  }
  
  return response;
};




export default function App() {

const { openModal } = useContext(ModalContext);
  const { triggerNotification } = useContext(TriggerNotificationContext);


  // --- STATO PER IL TEMA ---
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'dark');

  // Gestione dinamica del tema dark/light
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prevTheme => (prevTheme === 'dark' ? 'light' : 'dark'));
  };


  // stato utente
  const [user, setUser] = useState(null)

    // STATO per statistiche generali

  const [statGen, setStatGen] = useState(null)


  // STATO per statistiche utente
  
    const [statUtente, setStatUtente] = useState(null)

  useEffect(() => {
        getUserInfo().then(user => setUser(user));


        fetch("/api/home/stats")
      .then(response => response.json())
      .then(data => setStatGen(data))
      .catch(err => console.error("Errore nel recupero delle statistiche generali:", err));



      fetch("/api/utenti/stat_utente")
        .then(response => response.json())
        .then(data => setStatUtente(data))
        .catch(err => console.error("Errore nel recupero delle statistiche utente:", err));
      
    }, []);


    // stato per ricerca utente nella classifica
    const [searchTerm, setSearchTerm] = useState("");





    const [loading, setLoading] = useState(true)

  useEffect(() => {
    if(statGen && user && statUtente) setLoading(false)
  }, [statGen, user, statUtente])

    if (loading) return <Loader />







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
                                {
                                  statUtente.punti.storico.map((item, index) => (
                                    <tr key={index}>
                                    <td>{item.denominazione_evento}</td>
                                    <td style={(item.tipo === "AGGIUNTA") ? {color: 'green',fontWeight:'900'} : {color: 'red',fontWeight:'900'}}>
                                      {(item.tipo === "AGGIUNTA") ? "+"+item.punti : "-"+item.punti}
                                    </td>
                                    <td>{formattaData_OnlyData(item.data_ora_operazione)}</td>
                                    </tr>
                                  ))
                                }
                            </tbody>
                        </table>
      ),
      confirmText: "Ok",
      cancelText: "Annulla",
      style: "primary",
      max_width: "90%"
    })
    }



  return (
    <>
      {/* --- SIDEBAR DI NAVIGAZIONE --- */}
      <aside className="sidebar">
        <img className="sidebar-brand" />
        <ul className="sidebar-menu">
          <li className="menu-item">
            <a href="../">
              <span className="material-symbols-outlined">home</span>
              <span>Corsi</span>
            </a>
          </li>
          <li className="menu-item active">
            <a href="#">
              <span className="material-symbols-outlined">trophy</span>
              <span>Classifica generale</span>
            </a>
          </li>
            {
              (user.ruolo === "SUPERUSER") && (
                <li className="menu-item">
                <a href="/src/admin/">
                  <span className="material-symbols-outlined">admin_panel_settings</span>
                  <span>Amministrazione</span>
                </a>
                </li>
              )
            }
        </ul>
        
      </aside>

      {/* --- CORPO PRINCIPALE --- */}
      <main className="main-content">
        
        {/* Navbar */}
        <header className="navbar">
          <div className="nav-left">
            <span style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--text-secondary)' }}>Classifica generale</span>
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
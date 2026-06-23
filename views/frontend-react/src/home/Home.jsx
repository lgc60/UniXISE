import React, { useState, useEffect, useContext } from "react";
import ModalContext from "../global_components/modal/ModalContext";
import TriggerNotificationContext from "../global_components/triggerNotification/TriggerNotificationContext";

import UserProfile, {getUserInfo} from "../global_components/userProfile/UserProfile";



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
  const [user, setUser] = useState({})

  useEffect(() => {
        getUserInfo().then(user => setUser(user));
    }, []);



  // --- STATO PER I CORSI (MATERIE) ---
  const [materie, setMaterie] = useState([]);

  useEffect(() => {
    fetch("/api/materie")
      .then(response => response.json())
      .then(data => setMaterie(data))
      .catch(err => console.error("Errore nel recupero delle materie:", err));
  }, []);



  return (
    <>
      {/* --- SIDEBAR DI NAVIGAZIONE --- */}
      <aside className="sidebar">
        <img className="sidebar-brand" />
        <ul className="sidebar-menu">
          <li className="menu-item active">
            <a href="#">
              <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/>
              </svg>
              <span>Corsi</span>
            </a>
          </li>
        </ul>
        
      </aside>

      {/* --- CORPO PRINCIPALE --- */}
      <main className="main-content">
        
        {/* Navbar */}
        <header className="navbar">
          <div className="nav-left">
            <span style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--text-secondary)' }}>Dashboard Studente</span>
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

            <UserProfile />
          </div>
        </header>

        {/* Contenuti Dashboard */}
        <div className="dashboard-body">
            
          <div className="welcome-banner">
            <div className="welcome-text">
              <h1>Bentornato{user.nome && (", " + user.nome)}!</h1>
              <p>Continua a esercitarti su UniXISE</p>
            </div>
            <div className="stats-badge-container">
              <div className="stat-badge">
                <span className="stat-number">_NUM_</span>
                <span className="stat-label">Esercitazioni</span>
              </div>
              <div className="stat-badge">
                <span className="stat-number">_NUM_</span>
                <span className="stat-label">Simulazioni</span>
              </div>
              <div className="stat-badge">
                <span className="stat-number">_NUM_</span>
                <span className="stat-label">Punti</span>
              </div>
            </div>
          </div>

          {/* Griglia dei Corsi */}
          <div>
            <div className="section-header">
              <h2 className="section-title">I miei corsi</h2>
            </div>
            <div className="grid-courses">
              {materie.map(materia => (
                <div className="course-card" key={materia.id}>
                  <div>
                    <div className="course-header">
                      <div className="course-icon-wrapper">
                        <span class="material-symbols-outlined">book_5</span>
                      </div>
                      {/*<button className="bookmark-btn active">
                        <svg width="20" height="20" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M5 4a2 2 0 012-2h6a2 2 0 012 2v14l-5-2.5L5 18V4z"/>
                        </svg>
                      </button>*/}
                    </div>

                    <h3 className="course-title">{materia.nome_materia}</h3>
                    <div className="course-prof">{materia.nome} {materia.cognome}</div>
                    <p className="course-description">{materia.descrizione}</p>
                  </div>

                  <div className="course-footer">
                    <a className="btn-course" href={`../course_page/?id=${materia.id}`}>
                      Accedi al corso →
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>

          

        </div>
      </main>

    </>
  );
}
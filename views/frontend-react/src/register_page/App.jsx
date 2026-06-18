import React, { useState, useEffect } from 'react';
import { useContext } from "react";

import TriggerNotificationContext from "../global_components/triggerNotification/TriggerNotificationContext";


export default function App() {
    //stato per cambio tema
    const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'dark');

    const [showPassword, setShowPassword] = useState(false);
  

  const { triggerNotification } = useContext(TriggerNotificationContext);


  // Stati per i campi del form
  const [nome, setNome] = useState('');
  const [cognome, setCognome] = useState('');
  const [ruolo, setRuolo] = useState('student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');




  // Gestione dinamica del tema dark/light
      useEffect(() => {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('theme', theme);
      }, [theme]);



  const handleSubmit = async (e) => {

    e.preventDefault();

    try {

        const response = await fetch(
            "/api/utenti/register",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    nome,
                    cognome,
                    email,
                    password
                })
            }
        );

        const data =
            await response.json();

        if (!response.ok) {

            triggerNotification(
            "Errore di registrazione",
            "Si è verificato un errore nella registrazione.",
            "error"
        );

            return;

        }

        triggerNotification(
            "Registrazione avvenuta con successo",
            "La registrazione è avvenuta con successo.",
            "success"
        );

        window.location =
            "../login_page/";

    }
    catch (err) {

        console.error(err);

        triggerNotification(
            "Errore di connessione",
            "",
            "error"
        );

    }

};

  return (
    <div className="auth-body-layout">
      {/* Navbar */}
      <header className="navbar">
        <div className="nav-left">
          <div className='navbar brand-logo'></div>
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
        </div>
      </header>

      {/* Card di Autenticazione */}
      <div className="auth-wrapper">
        <div className="auth-card">
          <div className="auth-header">
            <div className='page-brand-logo'></div>
            <h1 className="auth-title">Registrati</h1>
          </div>

          <form id="registerForm" className="auth-form" onSubmit={handleSubmit}>
            {/* Riga Nome e Cognome */}
            <div className="form-row" style={{ display: 'flex', gap: '16px' }}>
              <div className="form-group" style={{ flex: 1 }}>
                <label className="form-label" htmlFor="nome">Nome</label>
                <input 
                  className="form-input" 
                  type="text" 
                  id="nome" 
                  placeholder="Mario" 
                  required
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                />
              </div>
              <div className="form-group" style={{ flex: 1 }}>
                <label className="form-label" htmlFor="cognome">Cognome</label>
                <input 
                  className="form-input" 
                  type="text" 
                  id="cognome" 
                  placeholder="Rossi" 
                  required
                  value={cognome}
                  onChange={(e) => setCognome(e.target.value)}
                />
              </div>
            </div>
            
            {/* Email */}
            <div className="form-group">
              <label className="form-label" htmlFor="email">Email</label>
              <input 
                className="form-input" 
                type="email" 
                id="email" 
                placeholder="m.rossi12@studenti.unipi.it" 
                required 
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            {/* Password */}
            <div className="form-group">
              <label className="form-label" htmlFor="password">Password</label>
              <div className="password-input-wrapper">
    <input 
      className="form-input" 
      type={showPassword ? "text" : "password"} // Cambia tipo dinamicamente
      id="password" 
      placeholder="Minimo 8 caratteri" 
      required 
      autoComplete="new-password"
      value={password}
      onChange={(e) => setPassword(e.target.value)}
      style={{ paddingRight: '45px' }} // Spazio per non far sovrapporre il testo all'icona
    />
    <button 
      type="button" 
      className="password-toggle-btn"
      onClick={() => setShowPassword(!showPassword)}
      aria-label={showPassword ? "Nascondi password" : "Mostra password"}
    >
      <span className="material-symbols-outlined">
        {showPassword ? 'visibility_off' : 'visibility'}
      </span>
    </button>
  </div>
            </div>

            <button type="submit" className="btn btn-primary" style={{ padding: '12px', marginTop: '8px', width: '100%' }}>
              Crea account
            </button>
          </form>

          <div className="auth-footer">
            Hai già un account? <a href="../login_page/" className="auth-link">Accedi</a>
          </div>
        </div>
      </div>
    </div>
  );
}
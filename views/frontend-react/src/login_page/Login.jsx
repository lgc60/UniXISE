import React, { useState, useEffect } from 'react';
import { useContext } from "react";

import TriggerNotificationContext from "../global_components/triggerNotification/TriggerNotificationContext";


const response = await fetch("/api/utenti/me");

if (response.ok) {
    const data = await response.json();

    if (data.authenticated) {
        window.location.href = "/src/home/";
    }
}



export default function App() {
    //stato per cambio tema
    const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'dark');

    const [showPassword, setShowPassword] = useState(false);

    
  const { triggerNotification } = useContext(TriggerNotificationContext);
  


  // Stato per i campi del form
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
            "/api/utenti/login",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email,
                    password
                })
            }
        );

        const data =
            await response.json();

        if (!response.ok) {

            triggerNotification(
            "Errore di login",
            "Le credenziali inserite non sono valide.",
            "error"
        );

            return;

        }

        window.location = "../home/";

    }
    catch (err) {

        console.error(err);

        alert(
            "Errore di connessione"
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
            <h1 className="auth-title">Accedi</h1>
            <p className="auth-subtitle">Inserisci le tue credenziali</p>
          </div>

          <form id="loginForm" className="auth-form" onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="email">Email</label>
              <input 
                className="form-input" 
                type="email" 
                id="email" 
                placeholder="nome.cognome@studenti.unipi.it" 
                required 
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="password">Password</label>
              <div className="password-input-wrapper">
    <input 
      className="form-input" 
      type={showPassword ? "text" : "password"} // Switch dinamico
      id="password" 
      placeholder="••••••••" 
      required 
      autoComplete="current-password" // Specifica che è la password attuale
      value={password}
      onChange={(e) => setPassword(e.target.value)}
      style={{ paddingRight: '45px' }} // Evita la sovrapposizione del testo all'icona
    />
    <button 
      type="button" // Evita il submit automatico del form al click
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
            <button type="submit" className="btn btn-primary">Entra nel portale</button>
          </form>

          <div className="auth-footer">
            Non hai ancora un account? <a href="../register_page/" className="auth-link">Registrati</a>
          </div>
        </div>
      </div>
    </div>
  );
}
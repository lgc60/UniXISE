import React, { useState, useEffect } from 'react';
import { useContext } from "react";

import TriggerNotificationContext from "../global_components/triggerNotification/TriggerNotificationContext";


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


  // Controllo sessione esistente all'avvio (se già autenticato, salta il login)
  useEffect(() => {
    const checkAuth = async () => {
        try {
            const response = await fetch("/api/utenti/me");
            if (response.ok) {
                const data = await response.json();
                if (data.authenticated) {
                    window.location.href = "/home/";
                }
            }
        } catch (err) {
            console.error("Errore verifica autenticazione:", err);
        }
    };
    checkAuth();
  }, []);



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

        window.location = "/home/";

    }
    catch (err) {

        console.error(err);

        alert(
            "Errore di connessione"
        );

    }

};


// Inizializzazione Pulsante Google Nativo
useEffect(() => {
    const handleCredentialResponse = async (response) => {
        try {
            const res = await fetch("/api/utenti/google-login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ idToken: response.credential })
            });

            const data = await res.json();

            if (!res.ok) {
                triggerNotification(
                    "Accesso Negato",
                    data.errore || "Impossibile completare l'accesso con Google.",
                    "error"
                );
                return;
            }

            window.location.href = "/home/";
        } catch (err) {
            console.error("Errore di connessione:", err);
            triggerNotification(
                "Errore di Connessione",
                "Impossibile collegarsi al server.",
                "error"
            );
        }
    };

    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

    if (!clientId) {
        triggerNotification(
            "Errore Configurazione",
            "Client ID di Google mancante nelle variabili d'ambiente.",
            "error"
        );
        return;
    }

    if (window.google) {
        window.google.accounts.id.initialize({
            client_id: clientId,
            callback: handleCredentialResponse
            // Rimosso: hosted_domain: "unipi.it"
        });

        window.google.accounts.id.renderButton(
            document.getElementById("googleBtnDiv"),
            { theme: theme === 'dark' ? 'filled_black' : 'outline', size: 'large', width: '100%' }
        );
    }
}, [theme, triggerNotification]);


    return (
        <div className="auth-body-layout">
            <header className="navbar">
                <div className="nav-left">
                    <div className='navbar brand-logo'></div>
                </div>
                <div className="nav-right">
                    <button 
                        className="theme-toggle-btn" 
                        onClick={() => setTheme(t => t === 'dark' ? 'light' : 'dark')} 
                        title="Cambia tema"
                    >
                        <span className="material-symbols-outlined">
                            {theme === 'dark' ? 'light_mode' : 'dark_mode'}
                        </span>
                    </button>
                </div>
            </header>

            <div className="auth-wrapper">
                <div className="auth-card">
                    <div className="auth-header">
                        <div className='page-brand-logo'></div>
                        <h1 className="auth-title">Accedi</h1>
                        <p className="auth-subtitle">Scegli la modalità di accesso</p>
                    </div>

                    {/* Div target per l'SDK JavaScript di Google */}
                    <div style={{ display: "flex", justifyContent: "center", marginBottom: "20px" }}>
                        <div id="googleBtnDiv"></div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', margin: '15px 0', color: 'var(--text-muted)' }}>
                        <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border-color)' }}></div>
                        <span style={{ padding: '0 10px', fontSize: '0.85rem' }}>oppure con credenziali</span>
                        <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border-color)' }}></div>
                    </div>

                    {/* Form Tradizionale */}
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
                                    type={showPassword ? "text" : "password"} 
                                    id="password" 
                                    placeholder="••••••••" 
                                    required 
                                    autoComplete="current-password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    style={{ paddingRight: '45px' }}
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
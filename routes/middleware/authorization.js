const express = require("express");
const router = express.Router();
const db = require("../../conn/db");



function requireAuth(ruoliConsentiti = []) {
    return (req, res, next) => {
        // 1. Controllo di base: l'utente è loggato?
        if (!req.session.user) {
            return res.status(401).json({
                errore: "Non autenticato"
            });
        }

        // 2. Controllo avanzato: se sono richiesti ruoli specifici, l'utente li ha?
        if (ruoliConsentiti.length > 0) {
            const ruoloUtente = req.session.user.id_ruolo;
            if (!ruoliConsentiti.includes(ruoloUtente)) {
                return res.status(403).json({
                    errore: "Accesso negato. Permessi insufficienti."
                });
            }
        }

        // Se supera i controlli, procede
        next();
    };
}


// Estrae il dominio da un indirizzo email (parte dopo la @, minuscolo)
function getEmailDomain(email) {
    if (!email || typeof email !== "string" || !email.includes("@")) return null;
    return email.split("@")[1].trim().toLowerCase();
}

// Vero se il dominio è unipi.it oppure un suo sottodominio (es. studenti.unipi.it)
function isUnipiDomain(email) {
    const dominio = getEmailDomain(email);
    if (!dominio) return false;
    return dominio === "unipi.it" || dominio.endsWith(".unipi.it");
}

// Verifica se l'utente in sessione ha id_ruolo = 3 (SUPERUSER) interrogando il DB
async function isSuperUser(idUtente) {
    const [permessi] = await db.query(
        "SELECT 1 FROM permessi_ruoli_utenti WHERE id_utente = ? AND id_ruolo = 3 LIMIT 1",
        [idUtente]
    );
    return permessi.length > 0;
}

/**
 * unipiAuth(req) -> Promise<boolean>
 *
 * true se:
 *  - l'utente in sessione è SUPERUSER (id_ruolo = 3), a prescindere dal metodo di login
 *  - oppure l'utente ha effettuato il login tramite Google E l'email ha dominio
 *    unipi.it (o un suo sottodominio, es. studenti.unipi.it)
 *
 * false in tutti gli altri casi (utente non loggato, login classico, dominio non unipi, ecc.)
 *
 * NOTA: richiede che req.session.user.loginMethod sia valorizzato a "google" o "local"
 * al momento del login (vedi utenti.js). Senza questo campo non è possibile distinguere
 * in modo affidabile un login Google da un account che semplicemente non ha password.
 */
async function unipiAuth(req) {
    if (!req.session.user) {
        return false;
    }

    // 1. Bypass per SUPERUSER, indipendentemente dal metodo di login
    if (await isSuperUser(req.session.user.id)) {
        return true;
    }

    // 2. Login effettuato tramite Google?
    if (req.session.user.loginMethod !== "google") {
        return false;
    }

    // 3. Dominio email unipi.it (o sottodomini)
    return isUnipiDomain(req.session.user.email);
}

// Middleware pronto per proteggere le route: usa unipiAuth() e risponde 403 se non autorizzato
function requireUnipiAuth() {
    return async (req, res, next) => {
        try {
            const autorizzato = await unipiAuth(req);
            if (!autorizzato) {
                return res.status(403).json({
                    errore: "Accesso riservato agli utenti unipi.it (o superuser)."
                });
            }
            next();
        } catch (err) {
            console.error("Errore in requireUnipiAuth:", err);
            res.status(500).json({ errore: "Errore nel controllo di autorizzazione unipi." });
        }
    };
}

module.exports = { requireAuth, unipiAuth, requireUnipiAuth, isUnipiDomain };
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


module.exports = { requireAuth }
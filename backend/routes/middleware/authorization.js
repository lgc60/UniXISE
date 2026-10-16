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

// ===========================================================================
// PROTEZIONE MATERIE CON unipi_restricted = 1
// ===========================================================================

// true / false / null (materia inesistente)
async function isMateriaRestricted(idMateria) {
    const [[materia]] = await db.query(
        "SELECT unipi_restricted FROM materie WHERE id = ?",
        [idMateria]
    );
    if (!materia) return null;
    return !!materia.unipi_restricted;
}

// risolve id_materia a partire dall'id di un esercizio
async function getIdMateriaDaEsercizio(idEsercizio) {
    const [[row]] = await db.query(
        "SELECT id_materia FROM esercizi WHERE id = ?",
        [idEsercizio]
    );
    return row ? row.id_materia : null;
}

// risolve id_materia a partire dall'id di un'esercitazione (o simulazione d'esame)
async function getIdMateriaDaEsercitazione(idEsercitazione) {
    const [[row]] = await db.query(
        "SELECT id_materia FROM esercitazioni WHERE id = ?",
        [idEsercitazione]
    );
    return row ? row.id_materia : null;
}

// true se l'utente è MANAGER (id_ruolo = 2) proprio di questa materia
async function isManagerDiMateria(idUtente, idMateria) {
    const [righe] = await db.query(
        "SELECT id FROM permessi_ruoli_utenti WHERE id_utente = ? AND id_ruolo = 2 AND id_materia = ?",
        [idUtente, idMateria]
    );
    return righe.length > 0;
}

// Nucleo del controllo: dato un id_materia già risolto, decide se si può proseguire
// e scrive direttamente la risposta di errore se serve.
// Accesso consentito se la materia non è riservata, oppure se l'utente è:
// SUPERUSER, MANAGER di QUESTA materia, o login Google con dominio unipi.it.
async function verificaAccessoMateria(req, res, idMateria) {
    if (idMateria === null || idMateria === undefined) {
        res.status(404).json({ errore: "Risorsa non trovata." });
        return false;
    }

    const restricted = await isMateriaRestricted(idMateria);
    if (restricted === null) {
        res.status(404).json({ errore: "Materia non trovata." });
        return false;
    }

    if (!restricted) return true; // materia libera: nessun controllo aggiuntivo

    // SUPERUSER o login Google unipi.it
    if (await unipiAuth(req)) return true;

    // MANAGER proprio di questa materia
    if (await isManagerDiMateria(req.session.user.id, idMateria)) return true;

    res.status(403).json({ errore: "Materia riservata agli utenti unipi.it, ai manager del corso o ai superuser." });
    return false;
}

// ---- Adapter 1: da usare con router.param(nomeParam, ...) -----------------
// resolver(value) -> Promise<idMateria|null>. Passare null se "value" è già
// direttamente l'id_materia (caso di :idMateria nel path).
function unipiParamGuard(resolver = null) {
    return async (req, res, next, value) => {
        try {
            const idMateria = resolver ? await resolver(value) : value;
            const ok = await verificaAccessoMateria(req, res, idMateria);
            if (ok) next();
        } catch (err) {
            console.error("unipiParamGuard:", err);
            res.status(500).json({ errore: "Errore nel controllo di autorizzazione." });
        }
    };
}

// ---- Adapter 2: middleware normale, per id passati via query string o body -
// extractor(req) -> idMateria oppure Promise<idMateria>
function unipiGuard(extractor) {
    return async (req, res, next) => {
        try {
            const idMateria = await extractor(req);
            const ok = await verificaAccessoMateria(req, res, idMateria);
            if (ok) next();
        } catch (err) {
            console.error("unipiGuard:", err);
            res.status(500).json({ errore: "Errore nel controllo di autorizzazione." });
        }
    };
}

// Restituisce gli id delle materie di cui l'utente è MANAGER (id_ruolo = 2)
async function getMaterieGestite(idUtente) {
    const [righe] = await db.query(
        "SELECT id_materia FROM permessi_ruoli_utenti WHERE id_utente = ? AND id_ruolo = 2 AND id_materia IS NOT NULL",
        [idUtente]
    );
    return righe.map(r => r.id_materia);
}

module.exports = {
    requireAuth,
    unipiAuth,
    requireUnipiAuth,
    isUnipiDomain,
    isMateriaRestricted,
    isManagerDiMateria,
    getMaterieGestite,
    getIdMateriaDaEsercizio,
    getIdMateriaDaEsercitazione,
    unipiParamGuard,
    unipiGuard
};
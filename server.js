const express = require("express");
const mysql = require("mysql2/promise");
const path = require("path");
const bcrypt = require("bcrypt");
const session = require("express-session");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

require("dotenv").config();

// Controllo esplicito: senza un SESSION_SECRET valido le sessioni sarebbero
// facilmente falsificabili. Meglio fermare subito il server che avviarlo in
// uno stato insicuro.
if (!process.env.SESSION_SECRET) {
    console.error("❌ SESSION_SECRET non definito nel file .env. Imposta un valore segreto e riavvia il server.");
    process.exit(1);
}

const app = express();

// Header di sicurezza di base (X-Content-Type-Options, X-Frame-Options, ecc.)
app.use(helmet());

// express middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// session middleware
app.use(
    session({
        secret: process.env.SESSION_SECRET,
        resave: false,
        saveUninitialized: false,
        cookie: {
            httpOnly: true,
            // In produzione il cookie di sessione deve viaggiare solo su HTTPS
            secure: process.env.NODE_ENV === "production",
            // Mitiga rischi CSRF mantenendo comunque la navigazione normale
            sameSite: "lax",
            maxAge: 1000 * 60 * 60 * 24 * 7
        }
        // NOTA: in produzione va usato uno store di sessione persistente
        // (es. connect-mysql2 o connect-redis) al posto del MemoryStore di
        // default di express-session, che è pensato solo per sviluppo/debug
        // e sconsiglia esplicitamente se stesso in produzione.
    })
);


// directory principali (percorsi assoluti: indipendenti dalla working directory di avvio)
app.use(express.static(path.join(__dirname, "views")));
app.use(express.static(path.join(__dirname, "public")));

const db = require("./conn/db");



//#region HOME

const home_router = require("./routes/home/home");
app.use("/api/home", home_router);

//#endregion


//#region COURSE PAGE

// =========================================================================
// ROUTE GETTING CORSI/MATERIE
// GETTING PER MATERIE CON ID
// GETTING DEI TAG PER INIZIO ESERCITAZIONE SU UNA MATERIA
// =========================================================================
const materie_router = require("./routes/corsi_workspace/materie");
app.use("/api/materie", materie_router);


//#endregion



//#region WORKSPACE


// =========================================================================
// POST PER INIZIO ESERCITAZIONE
// ROUTE GET PER CREAZIONE ESERCITAZIONE IN WORKSPACE: recupero esercizi dal db e restituisco array
// ROUTE PER CONSEGNA ESERCITAZIONE
// =========================================================================
const esercitazioni_router = require("./routes/corsi_workspace/esercitazioni");
app.use("/api/esercitazioni", esercitazioni_router);





// =========================================================================
// ROUTE POST PER SALVATAGGIO RISPOSTE UTENTE
// ROUTE GET PER CARICARE RISPOSTE UTENTE
// =========================================================================
const risposte_esercizi_router = require("./routes/corsi_workspace/risposte_esercizi");
app.use("/api/risposte", risposte_esercizi_router);




// =========================================================================
// ESERCIZI: recupero delle opzioni di risposta da usare negli esercizi nelle tabs
// =========================================================================
const esercizi_router = require("./routes/corsi_workspace/esercizi");
app.use("/api/esercizi", esercizi_router);






// =========================================================================
// ESERCIZI CODICE: recupero test case
// =========================================================================

const testcase_router = require("./routes/corsi_workspace/testcase");
app.use("/api/testcase", testcase_router);

// =========================================================================
// ESERCIZI CODICE: esecuzione codice in sandbox
// =========================================================================
const exec_router = require('./routes/corsi_workspace/executecode');
app.use("/api/execute", exec_router.router);




// =========================================================================
// REVISIONE ESERCITAZIONE
// =========================================================================
const rev_router = require('./routes/corsi_workspace/revisione_esercitazione');
app.use("/api/revisione_esercitazione", rev_router);



// =========================================================================
// ESAMI
// =========================================================================
const exam_simulation_router = require('./routes/corsi_workspace/simulazioni_esami');
app.use("/api/simulazioni_esami", exam_simulation_router);



//#endregion




//#region CONSOLE AMMINISTRAZIONE




// =========================================================================
//  ADMIN -- GESTIONE DEL CORSO
// =========================================================================
const course_manage_router = require('./routes/admin/course_manage');
app.use("/api/manager", course_manage_router);




// =========================================================================
// ADMIN -- CONSOLE AMMINISTRAZIONE
// =========================================================================
const admin_router = require('./routes/admin/admin');
app.use("/api/admin", admin_router);



//#endregion





//#region AUTH, LOGIN, REGISTRAZIONE, RECUPERO UTENTI

// Limita i tentativi ripetuti su login/registrazione/google-login per
// mitigare attacchi di brute-force e credential stuffing.
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minuti
    max: 30, // massimo 30 richieste per IP nella finestra, su tutte le route di /api/utenti
    standardHeaders: true,
    legacyHeaders: false,
    message: { errore: "Troppi tentativi. Riprova tra qualche minuto." }
});

const utenti_router = require("./routes/auth/utenti");
app.use("/api/utenti", authLimiter, utenti_router);

//#endregion










//#region APP GET PAGINE


const frontendSrc = path.join(__dirname, "frontend", "src");
const frontendPublic = path.join(__dirname, "frontend", "public");

app.use("/css", express.static(path.join(frontendSrc, "css")));
app.use("/js", express.static(path.join(frontendSrc, "js")));
app.use("/favicon", express.static(path.join(frontendPublic, "images", "favicon")));
app.use(express.static(frontendPublic));


//#endregion










// avvio server express (dopo pool connection con conn/db.js)
const PORT = process.env.PORT || 3000;

// Test di connessione al database MySQL
db.getConnection()
    .then((connection) => {
        console.log("✅ Connessione al database riuscita!");
        connection.release(); // Rilascia la connessione al pool

        // Avvio del server Express solo dopo la conferma del DB
        app.listen(PORT, "0.0.0.0", () => {
            console.log(`🚀 Server Express avviato sulla porta ${PORT}`);
        });
    })
    .catch((err) => {
        console.error("❌ ERRORE DI CONNESSIONE AL DATABASE:");
        console.error(err.message);
        console.error("👉 Verifica il file .env del backend e assicurati che MySQL sia attivo (es. XAMPP).");
    });
const express = require("express");
const mysql = require("mysql2/promise");
const path = require("path");
const bcrypt = require("bcrypt");
const session = require("express-session");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

// Fix problema #4: store di sessione persistente al posto del MemoryStore
// di default (che express-session stesso sconsiglia in produzione: perde
// le sessioni ad ogni riavvio del processo e non è condiviso tra più
// repliche). Riusiamo il pool MySQL già esistente (./conn/db), quindi non
// serve una connessione separata.
//
// Richiede: npm install express-mysql-session
const MySQLStoreFactory = require("express-mysql-session");
const MySQLStore = MySQLStoreFactory(session);

require("dotenv").config({
    path: path.join(__dirname, ".env")
});

// Controllo esplicito: senza un SESSION_SECRET valido le sessioni sarebbero
// facilmente falsificabili. Meglio fermare subito il server che avviarlo in
// uno stato insicuro.
if (!process.env.SESSION_SECRET) {
    console.error("❌ SESSION_SECRET non definito nel file .env. Imposta un valore segreto e riavvia il server.");
    process.exit(1);
}

const app = express();

// Header di sicurezza di base (X-Content-Type-Options, X-Frame-Options, ecc.)
app.use(
    helmet({
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],
                scriptSrc: ["'self'", "https://cdn.jsdelivr.net", "https://accounts.google.com/gsi/client"],
                workerSrc: ["'self'", "blob:"],
                styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://cdn.jsdelivr.net"],
                imgSrc: ["'self'", "data:", "https:"],
                fontSrc: ["'self'", "data:", "https://fonts.gstatic.com", "https://cdn.jsdelivr.net"],
                connectSrc: ["'self'", "https://accounts.google.com", "https://oauth2.googleapis.com"],
                frameSrc: ["'self'", "https://accounts.google.com"]
            }
        }
    })
);

// express middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// db va richiesto PRIMA del middleware di sessione: il session store
// riusa lo stesso pool di connessioni (./conn/db) invece di aprirne uno
// separato.
const db = require("./conn/db");

// Fix problema #4: store persistente su MySQL. `createDatabaseTable: true`
// crea automaticamente la tabella `sessions` al primo avvio se non esiste
// già; puoi disattivarlo e gestire la tabella via migrazione tua se
// preferisci controllo esplicito sullo schema.
const sessionStore = new MySQLStore(
    {
        createDatabaseTable: true,
        // pulizia periodica delle sessioni scadute
        checkExpirationInterval: 1000 * 60 * 15, // ogni 15 minuti
        expiration: 1000 * 60 * 60 * 24 * 7        // deve combaciare con cookie.maxAge sotto
    },
    db
);

sessionStore.on("error", (err) => {
    console.error("❌ Errore nello store di sessione MySQL:", err.message);
});

// session middleware
app.use(
    session({
        secret: process.env.SESSION_SECRET,
        store: sessionStore,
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
    })
);


// directory principali (percorsi assoluti: indipendenti dalla working directory di avvio)
app.use(express.static(path.join(__dirname, "views")));
app.use(express.static(path.join(__dirname, "public")));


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



// =========================================================================
// IMMAGINI: risoluzione dei riferimenti image:ID nei testi degli esercizi
// (la gestione della libreria immagini del corso è in /api/manager)
// =========================================================================
const immagini_router = require('./routes/immagini/immagini');
app.use("/api/immagini", immagini_router);



//#endregion





//#region AUTH, LOGIN, REGISTRAZIONE, RECUPERO UTENTI

const utenti_router = require("./routes/auth/utenti");
app.use("/api/utenti", utenti_router);

//#endregion








//#region UPLOADS

const uploadsDir = path.join(__dirname, "uploads");

app.use("/uploads", express.static(uploadsDir));

//#endregion



//#region APP GET PAGINE (frontend buildato con Vite)

const frontendSrc = path.join(__dirname, "..", "frontend", "src");
const frontendDist = path.join(__dirname, "..", "frontend", "src", "dist");

// --- Asset "grezzi", NON gestiti dal bundler di Vite -----------------------
// Le index.html referenziano questi path in modo assoluto (es. "/css/global.css",
// "/images/favicon/..."): Vite li lascia intenzionalmente invariati, quindi
// vanno serviti da Express dai sorgenti, sia in sviluppo (proxati da Vite
// sulla 5173) sia in produzione.
app.use("/css", express.static(path.join(frontendSrc, "css")));
app.use("/js", express.static(path.join(frontendSrc, "js")));
app.use(express.static(path.join(frontendSrc, "public"))); // copre /images/favicon/*, site.webmanifest, ecc.

// --- Bundle compilato da Vite (JS/CSS bundlati con hash, una index.html per pagina) ---
app.use(express.static(frontendDist));

app.get("/", (req, res) => {
    res.redirect("/home/");
});

//#endregion





//#region TUTOR AI

const tutor_router = require('./routes/corsi_workspace/tutor');
app.use("/api/tutor", tutor_router);

//#endregion


// 404: API -> JSON, tutto il resto -> pagina di errore del frontend (se presente in dist)
app.use((req, res) => {
    if (req.path.startsWith("/api/")) {
        return res.status(404).json({ errore: "Endpoint non trovato." });
    }

    const errorPagePath = path.join(frontendDist, "error_page", "index.html");
    res.status(404).sendFile(errorPagePath, (err) => {
        if (err) {
            res.status(404).send("Pagina non trovata.");
        }
    });
});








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
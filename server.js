const express = require("express");
const mysql = require("mysql2/promise");
const path = require("path");
const bcrypt = require("bcrypt");
const session = require("express-session");
const fs = require("fs");

require("dotenv").config();

const app = express();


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
            maxAge: 1000 * 60 * 60 * 24 * 7
        }
    })
);


// directory principali
app.use(express.static("views"));
app.use(express.static("public"));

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

const utenti_router = require("./routes/auth/utenti");
app.use("/api/utenti", utenti_router);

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

    app.listen(PORT, "0.0.0.0", () => {
        console.log(`server express avviato sulla porta ${PORT}`);
    });

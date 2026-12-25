const express = require("express");
const router = express.Router();
const db = require("../../conn/db"); 

const { requireAuth, unipiParamGuard, unipiGuard, getIdMateriaDaEsercitazione } = require("../middleware/authorization");
router.use(requireAuth());
router.param("id", unipiParamGuard(getIdMateriaDaEsercitazione)); // copre /:id/info e /:id/consegna

const { executeJS, executeTS } = require("./executecode");
const { risolviImmaginiInRighe } = require("../../services/immagini");



// route get per info esercitazione
router.get("/:id/info", async (req, res) => {
    try {
        const idEsercitazione = req.params.id
        const idUtente = req.session.user.id

        const [resp] = await db.execute(
            'SELECT * FROM esercitazioni WHERE id = ? AND id_utente = ?', [idEsercitazione, idUtente]
        )

        res.json(resp[0])

    } catch (e){
        res.status(500).json(e)
    }
})






// Salva le risposte inviate con la consegna, solo per gli esercizi dell'esercitazione.
// La risposta di un esercizio composito è un oggetto { idSottoDomanda: risposta }:
// ogni sotto-domanda va salvata anche singolarmente, perché è lì che viene corretta.
async function salvaRisposteConsegna(idEsercitazione, idUtente, risposte) {

    const [esercizi] = await db.execute(
        `
        SELECT ee.id_esercizio, figli.id AS id_figlio
        FROM esercizi_esercitazioni ee
        LEFT JOIN esercizi figli ON figli.id_esercizio_padre = ee.id_esercizio
        WHERE ee.id_esercitazione = ?
        `,
        [idEsercitazione]
    );

    const daSalvare = new Map();

    for (const { id_esercizio, id_figlio } of esercizi) {
        const risposta = risposte[id_esercizio];
        if (risposta === undefined) continue;

        daSalvare.set(id_esercizio, risposta);

        // sotto-domanda senza risposta: stringa vuota, come nel salvataggio dal workspace
        if (id_figlio !== null) {
            daSalvare.set(id_figlio, risposta?.[id_figlio] ?? "");
        }
    }

    for (const [idEsercizio, risposta] of daSalvare) {
        await db.execute(
            `
            INSERT INTO risposte_utente
            (
                id_utente,
                id_esercitazione,
                id_esercizio,
                risposta
            )
            VALUES (?, ?, ?, ?)

            ON DUPLICATE KEY UPDATE
                risposta = VALUES(risposta),
                data_ora = CURRENT_TIMESTAMP
            `,
            [
                idUtente,
                idEsercitazione,
                idEsercizio,
                JSON.stringify(risposta)
            ]
        );
    }
}


// FUNZIONE PER CONSEGNA
// Restituisce false se l'esercitazione era già stata consegnata (o non è dell'utente).
// risposte = null: valuta solo le risposte già salvate (consegna automatica).

async function consegnaEsercitazione(idEsercitazione, idUtente, risposte = null) {

        /* CHIUSURA ESERCITAZIONE */
        // La condizione su "consegnata" fa passare una sola richiesta, anche se ne
        // arrivano due insieme: i punti non possono essere accreditati due volte.
        const [chiusura] = await db.execute(
            `
            UPDATE esercitazioni
            SET data_ora_fine = NOW(), consegnata = 1
            WHERE id = ? AND id_utente = ? AND consegnata = 0
            `,
            [idEsercitazione, idUtente]
        );

        if (chiusura.affectedRows === 0) return false;

        /* SALVATAGGIO RISPOSTE */
        if (risposte) {
            await salvaRisposteConsegna(idEsercitazione, idUtente, risposte);
        }

        /* RECUPERO RISPOSTE */
        const [risultati] = await db.execute(
            `
            SELECT
                risposte_utente.id,
                risposte_utente.id_esercizio,
                risposte_utente.risposta,
                risposte_utente.esito_test_case,
                esercizi.id_tipo_domanda,
                esercizi.id_esercizio_padre
            FROM risposte_utente
            INNER JOIN esercizi ON risposte_utente.id_esercizio = esercizi.id
            WHERE risposte_utente.id_esercitazione = ?
            `,
            [idEsercitazione]
        );

        // Esercizi che, in questo batch, sono CONTAINER (hanno sotto-domande):
        // la loro riga in risposte_utente non va corretta come le altre (non ha
        // opzioni_risposta proprie), va invece aggregata DOPO aver corretto i figli.
        const idContainer = new Set(
            risultati
                .map(r => r.id_esercizio_padre)
                .filter(id => id !== null && id !== undefined)
        );

        // ESECUZIONE TEST CASE ALLA CONSEGNA

        for (const risposta of risultati) {

    if (risposta.id_tipo_domanda !== 1)
        continue;

    if (idContainer.has(risposta.id_esercizio))
        continue;

    const [testCases] = await db.execute(
        `
        SELECT
            id,
            nome_test,
            codice_test
        FROM test_case
        WHERE id_esercizio = ?
        `,
        [risposta.id_esercizio]
    );


    const [infoESRows] = await db.execute(
        `
        SELECT lang, evaluate_complexity FROM esercizi 
        WHERE id = ?
        `,
        [risposta.id_esercizio]
    );

    const infoES = infoESRows[0];

    const codice = JSON.parse(risposta.risposta);
    const evaluateComplexity = (infoES.evaluate_complexity == 1) ? true : false

    let esiti = null;

    switch (infoES.lang){
        case "javascript":
            esiti = await executeJS(testCases, codice, evaluateComplexity);
            break
        
        case "typescript":
            esiti = await executeTS(testCases, codice, evaluateComplexity);
            break
        
        default:
            esiti = await executeJS(testCases, codice, evaluateComplexity);
            break
    }

    

    await db.execute(
        `
        UPDATE risposte_utente
        SET esito_test_case = ?
        WHERE id = ?
        `,
        [
            JSON.stringify(esiti),
            risposta.id
        ]
    );

    risposta.esito_test_case =
        JSON.stringify(esiti);
}



//#region ACCREDITO PUNTEGGI E CONTROLLO RISPOSTE CORRETTE


        /* DATI ESERCITAZIONE */

const [dati_esercitazione] = await db.execute(
    `
    SELECT
        esercitazioni.tipo,
        materie.nome_materia,
        esercitazioni.id_materia
    FROM esercitazioni, materie
    WHERE esercitazioni.id = ?
      AND esercitazioni.id_utente = ?
      AND esercitazioni.id_materia = materie.id
    `,
    [
        idEsercitazione,
        idUtente
    ]
);

const tipoEsercitazione =
    dati_esercitazione[0].tipo;

const nomeMateria =
    dati_esercitazione[0].nome_materia;

const idMateria =
    dati_esercitazione[0].id_materia;


/* NUMERO ESERCIZI DELL'ESERCITAZIONE */

const [numero_esercizi] = await db.execute(
    `
    SELECT COUNT(*) AS numero
    FROM esercizi_esercitazioni
    WHERE id_esercitazione = ?
    `,
    [
        idEsercitazione
    ]
);

const totaleEsercizi =
    Number(numero_esercizi[0].numero);


/* CORREZIONE */

let puntiPieni = 0;
const EPS = 1e-9;   // tolleranza per confronti in virgola mobile

for (const risposta of risultati) {

    // I container vengono aggregati DOPO, non corretti qui (non hanno opzioni proprie)
    if (idContainer.has(risposta.id_esercizio)) {
        continue;
    }

    // Le sotto-domande (figli) vengono corrette normalmente qui sotto, ma non
    // devono contribuire a puntiPieni/totaleEsercizi: quel conteggio è a livello
    // di esercizio "top level" (il container), non di singola sotto-domanda.
    const eSottoDomanda = !!risposta.id_esercizio_padre;

    if (
        risposta.id_tipo_domanda === 2 ||
        risposta.id_tipo_domanda === 7
    ) { // SCELTA SINGOLA, SELECT


        const [corretta] = await db.execute(
            `
            SELECT id
            FROM opzioni_risposta
            WHERE id_esercizio = ? AND corretta = 1
            `,
            [
                risposta.id_esercizio
            ]
        );


        if (corretta.length === 0) {
            continue;
        }


        const idCorretto =
            Number(corretta[0].id);

        const idUtenteRisposta =
            Number(
                JSON.parse(
                    risposta.risposta
                )
            );


        let punteggio = 0;


        if (
            idUtenteRisposta === idCorretto
        ) {
            punteggio = 1;
            if (!eSottoDomanda) puntiPieni++;
        }


        await db.execute(
            `
            UPDATE risposte_utente
            SET punteggio = ?
            WHERE id = ?
            `,
            [
                punteggio,
                risposta.id
            ]
        );


    } else if (
        risposta.id_tipo_domanda === 5
    ) { // COMPLETAMENTO (testo libero: si confronta con il testo dell'opzione corretta)


        const [corretta] = await db.execute(
            `
            SELECT testo_opzione
            FROM opzioni_risposta
            WHERE id_esercizio = ? AND corretta = 1
            `,
            [
                risposta.id_esercizio
            ]
        );


        if (corretta.length === 0) {
            continue;
        }


        // Normalizzazione: minuscolo, spazi ai bordi rimossi, spazi multipli collassati
        const normalizza = (s) =>
            String(s || "")
                .trim()
                .toLowerCase()
                .replace(/\s+/g, " ");

        const testoCorretto =
            normalizza(corretta[0].testo_opzione);

        let rispostaUtente = "";
        try {
            rispostaUtente = JSON.parse(risposta.risposta);
        } catch {
            rispostaUtente = risposta.risposta;
        }

        const testoUtente =
            normalizza(rispostaUtente);


        let punteggio = 0;


        if (
            testoUtente !== "" &&
            testoUtente === testoCorretto
        ) {
            punteggio = 1;
            if (!eSottoDomanda) puntiPieni++;
        }


        await db.execute(
            `
            UPDATE risposte_utente
            SET punteggio = ?
            WHERE id = ?
            `,
            [
                punteggio,
                risposta.id
            ]
        );


    } else if (
        risposta.id_tipo_domanda === 3
    ) { // SCELTA MULTIPLA


        const [corrette] = await db.execute(
            `
            SELECT id
            FROM opzioni_risposta
            WHERE id_esercizio = ?
              AND corretta = 1
            `,
            [
                risposta.id_esercizio
            ]
        );


        // una sotto-domanda senza risposta è salvata come stringa vuota
        const rispostaMultipla =
            JSON.parse(
                risposta.risposta
            );

        const selezionate =
            Array.isArray(rispostaMultipla)
                ? rispostaMultipla.map(Number)
                : [];


        const corretteIds =
            corrette.map(
                r => Number(r.id)
            );


        let giuste = 0;
        let sbagliate = 0;


        for (const id of selezionate) {


            if (
                corretteIds.includes(id)
            ) {
                giuste++;
            } else {
                sbagliate++;
            }


        }


        let punteggio =
            (giuste - sbagliate)
            /
            corretteIds.length;


        if (punteggio < 0) {
            punteggio = 0;
        }

        if (Math.abs(punteggio - 1) < EPS) {
            if (!eSottoDomanda) puntiPieni++;
        }


        await db.execute(
            `
            UPDATE risposte_utente
            SET punteggio = ?
            WHERE id = ?
            `,
            [
                punteggio,
                risposta.id
            ]
        );


    } else if (
        risposta.id_tipo_domanda === 1
    ) { // CODICE


        const esiti =
            JSON.parse(
                risposta.esito_test_case
            );


        // senza test case l'esercizio non è valutabile: il punteggio resta NULL
        if (esiti.length === 0) {
            continue;
        }


        let superati = 0;


        for (let tc of esiti) {

            if (tc.passato) {
                superati++;
            }

        }


        const punteggio =
            superati / esiti.length;

        if (superati === esiti.length) {
            if (!eSottoDomanda) puntiPieni++;
        }


        // salvo il punteggio sul db

        await db.execute(
            `
            UPDATE risposte_utente
            SET punteggio = ?
            WHERE id = ?
            `,
            [
                punteggio,
                risposta.id
            ]
        );


    }

}


/* ============================================================
   AGGREGAZIONE ESERCIZI COMPOSITI (container -> figli)
   ============================================================ */

for (const idPadre of idContainer) {

    const [padreRows] = await db.execute(
        `SELECT modalita_punteggio FROM esercizi WHERE id = ?`,
        [idPadre]
    );

    if (!padreRows.length) continue;

    const modalitaPunteggio = padreRows[0].modalita_punteggio || "PROPORZIONALE";

    const [figliRows] = await db.execute(
        `SELECT id FROM esercizi WHERE id_esercizio_padre = ?`,
        [idPadre]
    );

    const idsFigli = figliRows.map(f => f.id);

    if (!idsFigli.length) continue;

    const [punteggiFigli] = await db.execute(
        `
        SELECT punteggio
        FROM risposte_utente
        WHERE id_esercitazione = ?
          AND id_utente = ?
          AND id_esercizio IN (${idsFigli.map(() => "?").join(",")})
        `,
        [idEsercitazione, idUtente, ...idsFigli]
    );

    const punteggi = punteggiFigli.map(r => r.punteggio !== null ? Number(r.punteggio) : 0);

    let punteggioContainer;

    if (modalitaPunteggio === "TUTTO_O_NIENTE") {
        punteggioContainer = punteggi.every(p => Math.abs(p - 1) < EPS) ? 1 : 0;
    } else {
        punteggioContainer = punteggi.length
            ? punteggi.reduce((a, b) => a + b, 0) / punteggi.length
            : 0;
    }

    if (Math.abs(punteggioContainer - 1) < EPS) {
        puntiPieni++;
    }

    await db.execute(
        `
        UPDATE risposte_utente
        SET punteggio = ?
        WHERE id_esercitazione = ?
          AND id_utente = ?
          AND id_esercizio = ?
        `,
        [punteggioContainer, idEsercitazione, idUtente, idPadre]
    );

}


/* ============================================================
   CALCOLO PUNTEGGIO TOTALE
   ============================================================ */

const [somma_punteggi] = await db.execute(
    `
    SELECT
        COALESCE(
            SUM(punteggio),
            0
        ) AS punteggio_totale
    FROM risposte_utente
    WHERE id_esercitazione = ?
      AND id_utente = ?
      AND id_esercizio IN (
          SELECT id_esercizio FROM esercizi_esercitazioni WHERE id_esercitazione = ?
      )
    `,
    [
        idEsercitazione,
        idUtente,
        idEsercitazione
    ]
);


const punteggioTotale =
    Number(
        somma_punteggi[0].punteggio_totale
    );


/* ============================================================
   ACCREDITO PUNTI
   ============================================================ */

let denominazioneIncremento;


if (
    tipoEsercitazione === "ESAME"
) {

    denominazioneIncremento =
        `incremento simulazione - ${nomeMateria}`;

} else {

    denominazioneIncremento =
        `incremento esercitazione - ${nomeMateria}`;

}


await db.execute(
    `
    INSERT INTO storico_punti
    (
        denominazione_evento,
        punti,
        tipo,
        data_ora_operazione,
        id_materia,
        id_utente
    )
    VALUES (?, ?, ?, NOW(), ?, ?)
    `,
    [
        denominazioneIncremento,
        punteggioTotale,
        "AGGIUNTA",
        idMateria,
        idUtente
    ]
);


/* ============================================================
   CONTROLLO DELLA META' DEGLI ESERCIZI
   ============================================================ */

const metaEsercizi =
    totaleEsercizi / 2;


if (
    punteggioTotale < metaEsercizi
) {

    let denominazioneDecremento;


    if (
        tipoEsercitazione === "ESAME"
    ) {

        denominazioneDecremento =
            `decremento metà simulazione errata - ${nomeMateria}`;

    } else {

        denominazioneDecremento =
            `decremento metà esercitazione errata - ${nomeMateria}`;

    }


    await db.execute(
        `
        INSERT INTO storico_punti
        (
            denominazione_evento,
            punti,
            tipo,
            data_ora_operazione,
            id_materia,
            id_utente
        )
        VALUES (?, ?, ?, NOW(), ?, ?)
        `,
        [
            denominazioneDecremento,
            1,
            "RIMOZIONE",
            idMateria,
            idUtente
        ]
    );

}


/* ============================================================
   BONUS SIMULAZIONE PERFETTA
   ============================================================ */

if (
    tipoEsercitazione === "ESAME" &&
    puntiPieni === totaleEsercizi
) {

    await db.execute(
        `
        INSERT INTO storico_punti
        (
            denominazione_evento,
            punti,
            tipo,
            data_ora_operazione,
            id_materia,
            id_utente
        )
        VALUES (?, ?, ?, NOW(), ?, ?)
        `,
        [
            `incremento simulazione corretta - ${nomeMateria}`,
            2,
            "AGGIUNTA",
            idMateria,
            idUtente
        ]
    );

}



//#endregion

    return true;

}







// =========================================================================
// ROUTE PER CONSEGNA
// =========================================================================
router.post("/:id/consegna", async (req, res) => {
    const idEsercitazione = req.params.id;
    const idUtente = req.session.user.id;
    const risposte = req.body.risposte;

    try {

        const [righe] = await db.execute(
        `
        SELECT consegnata
        FROM esercitazioni
        WHERE id = ?
        AND id_utente = ?
        `,
        [idEsercitazione, idUtente]
    );

        // l'esercitazione non esiste o appartiene a un altro utente
        if(righe.length === 0){
            return res.status(404).json({
                success: false,
                message: "Esercitazione non trovata."
            });
        }

        if(righe[0].consegnata){
            // esercitazione già consegnata: non ri-esegue consegna
            console.log("esercitazione già consegnata!");
            res.status(409).json({
    success: false,
    message: "Esercitazione già consegnata."
});
        } else {
            // non ancora consegnata: può consegnare

            const consegnaEseguita = await consegnaEsercitazione(idEsercitazione, idUtente, risposte);

            // un'altra richiesta l'ha consegnata nel frattempo
            if (!consegnaEseguita) {
                return res.status(409).json({
                    success: false,
                    message: "Esercitazione già consegnata."
                });
            }

        res.json({
            success: true
        });

        }
        

    } catch (err) {
        console.log(err);
        res.status(500).json(err);
    }
});








// =========================================================================
// POST PER INIZIO ESERCITAZIONE (POST /api/esercitazioni)
// =========================================================================
router.post("/PUBBLICO", unipiGuard(req => req.body.idMateria), async (req, res) => {
    const idUtente = req.session.user.id
    
    try {

        const { idMateria, tags } = req.body;

        const tagRichiesti = req.body.tags;

        const [result] = await db.execute(
            `
            INSERT INTO esercitazioni (id_utente, id_materia)
            VALUES (?, ?)
            `, [idUtente, idMateria]
        );

        const idEsercitazione = result.insertId;

        console.log("Esercitazione creata:", idEsercitazione);
        console.log("Tag richiesti:", tagRichiesti);

        // Elimina automaticamente eventuali duplicati
        const eserciziUnici = new Map();

        for (const tag of tagRichiesti) {

            console.log(
                `Ricerca esercizi per tag ${tag.tag} (${tag.quantita})`
            );

            const [esercizi] = await db.execute(
                `
                SELECT DISTINCT
                    esercizi.id,
                    esercizi.titolo,
                    esercizi.tipo
                FROM esercizi
                INNER JOIN esercizi_tag
                    ON esercizi.id = esercizi_tag.id_esercizio
                WHERE esercizi_tag.id_tag = ?
                AND esercizi.tipo = "PUBBLICO"
                ORDER BY RAND()
                LIMIT ?
                `,
                [
                    tag.tag,
                    tag.quantita
                ]
            );

            console.log(
                `Trovati ${esercizi.length} esercizi per il tag ${tag.tag}`
            );

            for (const esercizio of esercizi) {

                eserciziUnici.set(
                    esercizio.id,
                    esercizio
                );

            }
        }

        console.log(
            "Numero esercizi unici:",
            eserciziUnici.size
        );

        let ordine = 1;

        for (const esercizio of eserciziUnici.values()) {

            await db.execute(
                `
                INSERT INTO esercizi_esercitazioni
                (
                    id_esercitazione,
                    id_esercizio,
                    ordine_esercizio
                )
                VALUES (?, ?, ?)
                `,
                [
                    idEsercitazione,
                    esercizio.id,
                    ordine
                ]
            );

            console.log(
                "Associato esercizio",
                esercizio.id,
                "all'esercitazione",
                idEsercitazione
            );

            ordine++;
        }

        res.json({
            idEsercitazione
        });

    } catch (err) {

        console.error(err);

        res.status(500).json({
            errore: "Errore durante la generazione dell'esercitazione"
        });

    }
});










// =========================================================================
// ROUTE GET PER CARICAMENTO ESERCITAZIONE IN WORKSPACE (Risponde a: GET /api/esercitazioni)
// =========================================================================
router.get("/", unipiGuard(req => getIdMateriaDaEsercitazione(req.query.id)), async (req, res) => {

    try {
        const id = req.query.id; 
        const idUtente = req.session.user.id
        const [results] = await db.execute(
            `
            SELECT
                esercizi.id,
                esercizi.titolo,
                esercizi.testo,
                esercizi.id_tipo_domanda,
                esercizi.lang,
                esercizi.evaluate_complexity,
                esercizi.modalita_punteggio
            FROM esercizi
            INNER JOIN esercizi_esercitazioni ON esercizi.id = esercizi_esercitazioni.id_esercizio
            INNER JOIN esercitazioni ON esercizi_esercitazioni.id_esercitazione = esercitazioni.id
            WHERE esercizi_esercitazioni.id_esercitazione = ?
              AND esercitazioni.id_utente = ?
            ORDER BY esercizi_esercitazioni.ordine_esercizio
            `,
            [id, idUtente]
        );

        // Per ogni esercizio composito, recupero l'elenco delle sotto-domande
        // (le opzioni di ciascuna le carica il pannello figlio da /api/esercizi/:id/opzioni)
        const idsConFigli = results.map(e => e.id);
        if (idsConFigli.length) {
            const [figli] = await db.execute(
                `
                SELECT * FROM esercizi
                WHERE id_esercizio_padre IN (${idsConFigli.map(() => "?").join(",")})
                ORDER BY ordine_nel_gruppo ASC
                `,
                idsConFigli
            );

            results.forEach(es => {
                const figliDiQuestoEsercizio = figli.filter(f => f.id_esercizio_padre === es.id);
                if (figliDiQuestoEsercizio.length) {
                    es.figli = figliDiQuestoEsercizio;
                }
            });

            // <img src="image:ID"> → percorso reale in /uploads/images (testi di esercizi e sotto-domande)
            await risolviImmaginiInRighe([...results, ...figli]);
        }

        const [esame_params] = await db.execute(
            'SELECT esercitazioni.data_ora_scadenza, esercitazioni.tipo, esercitazioni.consegnata FROM esercitazioni, utenti WHERE esercitazioni.id_utente = utenti.id AND utenti.id = ? AND esercitazioni.id = ?',
            [idUtente, id]
        )

        // l'esercitazione non esiste o appartiene a un altro utente
        if (esame_params.length === 0) {
            return res.status(404).json({ errore: "Esercitazione non trovata." });
        }

        const scadenza_esercitazione = new Date(esame_params[0].data_ora_scadenza)
        const tipo_esercitazione = esame_params[0].tipo
        const consegnata = esame_params[0].consegnata


        // se il tempo è già scaduto per la simulazione d'esame, consegna automaticamente
        if(tipo_esercitazione === "ESAME" && new Date() > scadenza_esercitazione && !consegnata) {
            await consegnaEsercitazione(id, idUtente)
        }


        res.json(results);
    } catch (err) {
        res.status(500).json(err);
    }
});












// ESPORTA IL ROUTER
module.exports = router;
--
-- Database: `unixise`
--

-- --------------------------------------------------------

--
-- Struttura della tabella `esercitazioni`
--

CREATE TABLE `esercitazioni` (
  `id` int(11) NOT NULL,
  `id_utente` int(11) NOT NULL,
  `id_materia` int(11) NOT NULL,
  `data_ora_inizio` datetime DEFAULT current_timestamp(),
  `data_ora_fine` datetime DEFAULT NULL,
  `data_ora_scadenza` datetime DEFAULT NULL,
  `data_ora_scadenza_revisione` datetime DEFAULT NULL,
  `tipo` enum('ESERCITAZIONE','ESAME','','') NOT NULL DEFAULT 'ESERCITAZIONE',
  `consegnata` tinyint(1) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dump dei dati per la tabella `esercitazioni`
--

INSERT INTO `esercitazioni` (`id`, `id_utente`, `id_materia`, `data_ora_inizio`, `data_ora_fine`, `data_ora_scadenza`, `data_ora_scadenza_revisione`, `tipo`, `consegnata`) VALUES
(18, 10, 1, '2026-06-18 20:31:21', '2026-06-19 22:55:15', NULL, NULL, 'ESERCITAZIONE', 1),
(19, 10, 1, '2026-06-21 14:45:14', '2026-06-21 14:54:07', NULL, NULL, 'ESERCITAZIONE', 1),


-- --------------------------------------------------------

--
-- Struttura della tabella `esercizi`
--

CREATE TABLE `esercizi` (
  `id` int(11) NOT NULL,
  `titolo` varchar(200) NOT NULL,
  `testo` longtext NOT NULL,
  `debug_code` longtext DEFAULT NULL,
  `tipo` enum('PUBBLICO','ESAME') NOT NULL DEFAULT 'PUBBLICO',
  `lang` enum('javascript','typescript') DEFAULT NULL,
  `id_materia` int(11) NOT NULL,
  `data_creazione` datetime DEFAULT current_timestamp(),
  `id_autore` int(11) NOT NULL,
  `id_tipo_domanda` int(11) NOT NULL DEFAULT 1,
  `evaluate_complexity` tinyint(4) NOT NULL,
  `id_esercizio_padre` int(11) DEFAULT NULL,
  `ordine_nel_gruppo` int(11) DEFAULT NULL,
  `modalita_punteggio` enum('TUTTO_O_NIENTE','PROPORZIONALE') DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dump dei dati per la tabella `esercizi`
--

INSERT INTO `esercizi` (`id`, `titolo`, `testo`, `debug_code`, `tipo`, `lang`, `id_materia`, `data_creazione`, `id_autore`, `id_tipo_domanda`, `evaluate_complexity`, `id_esercizio_padre`, `ordine_nel_gruppo`, `modalita_punteggio`) VALUES
(1, 'Autobus', 'Si implementi una classe <b>Autobus</b> che estende la classe Veicolo.<br>\r\nLa classe Veicolo è composta da 3 attributi privati: targa (stringa alfanumerica di 7 caratteri), colore (stringa) e n_ruote (intero > 0).<br>\r\n\r\nImplementare l\'eccezione VeicoloError che viene sollevata se i parametri passati al costruttore non sono conformi con gli attributi richiesti.<br>\r\n\r\nFornire, per ogni attributo, i metodi di accesso in lettura e scrittura (questi ultimi devono, di nuovo, gestire le necessarie eccezioni). <br>\r\n\r\nInfine, riscrivere il metodo toString() per la classe Veicolo che restituisce la stringa che elenca (in ordine) le caratteristiche del veicolo: targa, n_ruote, colore.<br>\r\n\r\nLa classe Autobus estende Veicolo con l\'aggiunta dell\'attributo privato n_porte (intero > 0) e fissando l\'attributo n_ruote=4.<br>\r\n\r\nFornire il metodo di accesso in lettura e scrittura per l\'attributo privato  e gestire l\'inserimento di un valore non conforme con l\'attributo sollevando l\'eccezione VeicoloError. Sovrascrivere il metodo toString() di Veicolo aggiungendo l\'informazione sul numero delle ruote.\r\n', NULL, 'PUBBLICO', 'javascript', 1, '2026-05-30 19:21:01', 9, 1, 0, NULL, NULL, NULL),
(9, '', '', NULL, 'PUBBLICO', NULL, 1, '2026-06-03 19:03:33', 9, 3, 0, NULL, NULL, NULL),
(10, 'esercizio da completare', '<b>risposta aperta</b>', NULL, 'PUBBLICO', NULL, 1, '2026-06-04 10:37:49', 9, 4, 0, NULL, NULL, NULL),
(11, 'risposta multipla', 'multi', NULL, 'PUBBLICO', NULL, 1, '2026-06-04 10:37:49', 9, 3, 0, NULL, NULL, NULL),
(13, 'testcompletamento', 'Un oggetto è una mappa da [input] a valori.', NULL, 'PUBBLICO', NULL, 1, '2026-06-04 10:46:17', 9, 5, 0, NULL, NULL, NULL),
(14, 'sceltaselect esercizio', 'un oggetto è una [select] da chiavi a valori.', NULL, 'PUBBLICO', NULL, 1, '2026-06-04 11:12:15', 9, 7, 0, NULL, NULL, NULL),
(958, 'Carattere della successione', '<p>$\\displaystyle\\lim_{n\\to\\infty}\\sqrt{n^2+n}-n=$</p>', NULL, 'PUBBLICO', NULL, 2, '2026-08-08 19:24:12', 9, 2, 0, NULL, NULL, NULL),
(2150, 'K-esimo elemento più piccolo (ABR)', 'Dato un albero binario di ricerca e un intero positivo k, si scriva una funzione <i>kEsimo(T, k)</i> che restituisca la chiave del k-esimo nodo più piccolo dell\'albero, arrestando la ricerca appena trovato.', NULL, 'PUBBLICO', 'javascript', 3, '2026-09-13 14:46:44', 9, 1, 1, NULL, NULL, NULL),
(2166, 'Problem solving su Grafi', '<p>Sia $G=(V,E)$ un grafo non orientato memorizzato tramite liste di adiacenza, e sia $s \\in V$ un vertice sorgente.</p><p>Si progetti e si scriva una funzione <em>contaDispari(G, s)</em> che, dati $G$ e $s$, ritorni il numero di vertici $v \\in V$ a distanza <strong>dispari</strong> dalla sorgente $s$.</p><p></p><p>La complessità deve risultare in tempo $O(|V|+|E|)$.</p>', NULL, 'ESAME', 'javascript', 3, '2026-09-13 21:19:46', 9, 1, 1, NULL, NULL, NULL);

-- --------------------------------------------------------

--
-- Struttura della tabella `esercizi_esercitazioni`
--

CREATE TABLE `esercizi_esercitazioni` (
  `id_esercitazione` int(11) NOT NULL,
  `id_esercizio` int(11) NOT NULL,
  `ordine_esercizio` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;


-- --------------------------------------------------------

--
-- Struttura della tabella `esercizi_tag`
--

CREATE TABLE `esercizi_tag` (
  `id_esercizio` int(11) NOT NULL,
  `id_tag` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;



-- --------------------------------------------------------

--
-- Struttura della tabella `materie`
--

CREATE TABLE `materie` (
  `id` int(11) NOT NULL,
  `nome_materia` varchar(100) NOT NULL,
  `descrizione` text NOT NULL,
  `max_esercizi_esercitazione` int(11) NOT NULL,
  `max_esercizi_esame` int(11) NOT NULL,
  `minuti_per_es_simulazione` int(11) NOT NULL,
  `unipi_restricted` tinyint(1) NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dump dei dati per la tabella `materie`
--

INSERT INTO `materie` (`id`, `nome_materia`, `descrizione`, `max_esercizi_esercitazione`, `max_esercizi_esame`, `minuti_per_es_simulazione`, `unipi_restricted`) VALUES
(1, 'Materia', 'Corso di Materia.', 5, 4, 30, 1),


-- --------------------------------------------------------

--
-- Struttura della tabella `opzioni_risposta`
--

CREATE TABLE `opzioni_risposta` (
  `id` int(11) NOT NULL,
  `id_esercizio` int(11) NOT NULL,
  `testo_opzione` longtext NOT NULL,
  `corretta` tinyint(1) DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dump dei dati per la tabella `opzioni_risposta`
--

INSERT INTO `opzioni_risposta` (`id`, `id_esercizio`, `testo_opzione`, `corretta`) VALUES


(374, 958, '<p>$0$</p>', 0),
(375, 958, '<p>$-\\infty$</p>', 0),
(376, 958, '<p>$+\\infty$</p>', 0),
(377, 958, '<p>$\\displaystyle\\frac12$</p>', 1),


-- --------------------------------------------------------

--
-- Struttura della tabella `permessi_ruoli_utenti`
--

CREATE TABLE `permessi_ruoli_utenti` (
  `id` int(11) NOT NULL,
  `id_utente` int(11) NOT NULL,
  `id_ruolo` int(11) NOT NULL,
  `id_materia` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;


-- --------------------------------------------------------

--
-- Struttura della tabella `risorse_corso`
--

CREATE TABLE `risorse_corso` (
  `id` int(11) NOT NULL,
  `titolo` text NOT NULL,
  `contenuto` longtext NOT NULL,
  `id_materia` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dump dei dati per la tabella `risorse_corso`
--

INSERT INTO `risorse_corso` (`id`, `titolo`, `contenuto`, `id_materia`) VALUES
(1, 'Rappresentazione di alberi binari', '<p>Un <b>albero binario</b> è rappresentato ricorsivamente come un oggetto:</p><br><br>\r\n<code>\r\nT = { val, sx, dx }\r\n</code><br><br>\r\n<p>dove val è un valore, solitamente numerico o stringa (salvo diversa indicazione), sx è a sua volta un albero binario T, oppure ha valore null (o undefined) se il nodo non ha figlio sinistro, dx è a sua volta un albero binario T, oppure ha valore null (o undefined) se il nodo non ha figlio destro.</p>', 3),


-- --------------------------------------------------------

--
-- Struttura della tabella `risposte_utente`
--

CREATE TABLE `risposte_utente` (
  `id` int(11) NOT NULL,
  `id_utente` int(11) NOT NULL,
  `id_esercizio` int(11) NOT NULL,
  `risposta` longtext DEFAULT NULL,
  `data_ora` datetime DEFAULT current_timestamp(),
  `id_esercitazione` int(11) DEFAULT NULL,
  `id_partecipazione_esame` int(11) DEFAULT NULL,
  `punteggio` decimal(5,4) DEFAULT NULL,
  `test_case_passati` int(11) DEFAULT NULL,
  `test_case_totali` int(11) DEFAULT NULL,
  `esito_test_case` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`esito_test_case`))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Struttura della tabella `ruoli`
--

CREATE TABLE `ruoli` (
  `id` int(11) NOT NULL,
  `nome_ruolo` varchar(30) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dump dei dati per la tabella `ruoli`
--

INSERT INTO `ruoli` (`id`, `nome_ruolo`) VALUES
(2, 'MANAGER'),
(3, 'SUPERUSER');

-- --------------------------------------------------------

--
-- Struttura della tabella `sessions`
--

CREATE TABLE `sessions` (
  `session_id` varchar(128) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  `expires` int(11) UNSIGNED NOT NULL,
  `data` mediumtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dump dei dati per la tabella `sessions`
--

INSERT INTO `sessions` (`session_id`, `expires`, `data`) VALUES
('13G0R91sLeHvR9K7k7fvk_fnu-qQO9yE', 1790098759, '{\"cookie\":{\"originalMaxAge\":604800000,\"expires\":\"2026-09-17T08:37:06.817Z\",\"secure\":false,\"httpOnly\":true,\"path\":\"/\",\"sameSite\":\"lax\"},\"user\":{\"id\":9,\"nome\":\"Giulio\",\"cognome\":\"Palombo\",\"email\":\"giuni19giu@gmail.com\"}}'),
('Jl0jbkDDtEg76FWu6T0CylLYgcGmSVaH', 1789552250, '{\"cookie\":{\"originalMaxAge\":604800000,\"expires\":\"2026-09-16T09:32:32.062Z\",\"secure\":false,\"httpOnly\":true,\"path\":\"/\",\"sameSite\":\"lax\"},\"user\":{\"id\":9,\"nome\":\"Giulio\",\"cognome\":\"Palombo\",\"email\":\"giuni19giu@gmail.com\"}}');

-- --------------------------------------------------------

--
-- Struttura della tabella `storico_punti`
--

CREATE TABLE `storico_punti` (
  `id` int(11) NOT NULL,
  `tipo` enum('AGGIUNTA','RIMOZIONE','','') NOT NULL,
  `denominazione_evento` text NOT NULL,
  `punti` int(11) NOT NULL,
  `data_ora_operazione` datetime NOT NULL,
  `id_materia` int(11) DEFAULT NULL,
  `id_utente` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dump dei dati per la tabella `storico_punti`
--

INSERT INTO `storico_punti` (`id`, `tipo`, `denominazione_evento`, `punti`, `data_ora_operazione`, `id_materia`, `id_utente`) VALUES
(1, 'AGGIUNTA', 'inserimento di test', 10, '2026-06-24 12:45:04', 1, 10),
(2, 'RIMOZIONE', 'rimozione di test', 3, '2026-06-24 12:45:04', 1, 10),
(3, 'AGGIUNTA', 'incremento esercitazione', 0, '2026-08-17 12:03:26', 1, 9),

-- --------------------------------------------------------

--
-- Struttura della tabella `tag`
--

CREATE TABLE `tag` (
  `id` int(11) NOT NULL,
  `nome_tag` varchar(50) NOT NULL,
  `id_materia` int(11) NOT NULL,
  `tipo` text NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dump dei dati per la tabella `tag`
--

INSERT INTO `tag` (`id`, `nome_tag`, `id_materia`, `tipo`) VALUES
(1, 'classi', 1, 'PUBBLICO'),

-- --------------------------------------------------------

--
-- Struttura della tabella `test_case`
--

CREATE TABLE `test_case` (
  `id` int(11) NOT NULL,
  `id_esercizio` int(11) NOT NULL,
  `nome_test` varchar(100) NOT NULL,
  `codice_test` longtext NOT NULL,
  `visibile` tinyint(1) DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dump dei dati per la tabella `test_case`
--

INSERT INTO `test_case` (`id`, `id_esercizio`, `nome_test`, `codice_test`, `visibile`) VALUES
(2445, 2150, 'kEsimo – caso base', 'const T={val:5,sx:{val:3,sx:{val:2,sx:null,dx:null},dx:{val:4,sx:null,dx:null}},dx:{val:8,sx:null,dx:null}};\nassert.equal(kEsimo(T, 1), 2);\nassert.equal(kEsimo(T, 3), 4);\nassert.equal(kEsimo(T, 5), 8);', 1),
(2446, 2150, 'kEsimo – k=1 (minimo assoluto)', 'const T={val:5,sx:{val:3,sx:{val:2,sx:null,dx:null},dx:null},dx:{val:8,sx:null,dx:null}};\nassert.equal(kEsimo(T, 1), 2);', 1),
(2447, 2150, 'kEsimo – k pari al numero totale di nodi (massimo)', 'const T={val:5,sx:{val:3,sx:{val:2,sx:null,dx:null},dx:{val:4,sx:null,dx:null}},dx:{val:8,sx:null,dx:null}};\nassert.equal(kEsimo(T, 5), 8);', 1),
(2448, 2150, 'kEsimo – nodo singolo', 'assert.equal(kEsimo({val:7,sx:null,dx:null}, 1), 7);', 1),
(2805, 2166, 'Complessità contaDispari – O(|V|+|E|)', 'function __genCatenaND2166(n){\n    const G = [];\n    for (let i = 0; i < n; i++) {\n        const adj = [];\n        if (i > 0) adj.push(i - 1);\n        if (i < n - 1) adj.push(i + 1);\n        G.push(adj);\n    }\n    return G;\n}\nfunction __wrap2166(G){ return contaDispari(G, 0); }\nassertGraphComplexity(__wrap2166, \"V_E\", __genCatenaND2166, [200,2000,20000]);', 1),
(2806, 2166, 'contaDispari – catena semplice', '// distanze da 0: 0,1,2,3,4 -> dispari: indici 1 e 3\nconst G=[[1],[0,2],[1,3],[2,4],[3]];\nassert.equal(contaDispari(G, 0), 2);', 1),
(2807, 2166, 'contaDispari – vertice irraggiungibile (non contato)', '// vertice 2 e 3 isolati dalla componente di s\nconst G=[[1],[0],[],[]];\nassert.equal(contaDispari(G, 0), 1);', 1),
(2808, 2166, 'contaDispari – sorgente isolata (nessun vertice a distanza dispari)', 'const G=[[],[]];\nassert.equal(contaDispari(G, 0), 0);', 1),
(2809, 2166, 'contaDispari – grafo con cicli (distanza minima, non un cammino qualsiasi)', '// 0-1,0-2,1-3,2-3,3-4: dist=0:0,1:1,2:1,3:2(min tra due cammini),4:3\n// dispari: 1,2 (dist1) e 4 (dist3) -> 3 vertici\nconst G=[\n    [1,2],   // 0\n    [0,3],   // 1\n    [0,3],   // 2\n    [1,2,4], // 3\n    [3]      // 4\n];\nassert.equal(contaDispari(G, 0), 3);', 1);

-- --------------------------------------------------------

--
-- Struttura della tabella `tipi_domanda`
--

CREATE TABLE `tipi_domanda` (
  `id` int(11) NOT NULL,
  `nome_tipo` varchar(50) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dump dei dati per la tabella `tipi_domanda`
--

INSERT INTO `tipi_domanda` (`id`, `nome_tipo`) VALUES
(1, 'CODICE'),
(5, 'COMPLETAMENTO'),
(4, 'RISPOSTA_APERTA'),
(3, 'SCELTA_MULTIPLA'),
(7, 'SCELTA_SELECT'),
(2, 'SCELTA_SINGOLA');

-- --------------------------------------------------------

--
-- Struttura della tabella `tutor_progresso`
--

CREATE TABLE `tutor_progresso` (
  `id_utente` int(11) NOT NULL,
  `id_esercitazione` int(11) NOT NULL,
  `id_esercizio` int(11) NOT NULL,
  `hint_count` int(11) NOT NULL DEFAULT 0,
  `messaggi_count` int(11) NOT NULL DEFAULT 0,
  `fase_soluzione_raggiunta` tinyint(1) NOT NULL DEFAULT 0,
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;


-- --------------------------------------------------------

--
-- Struttura della tabella `utenti`
--

CREATE TABLE `utenti` (
  `id` int(11) NOT NULL,
  `nome` varchar(50) NOT NULL,
  `cognome` varchar(50) NOT NULL,
  `email` varchar(100) NOT NULL,
  `password_hash` varchar(255) DEFAULT NULL,
  `data_registrazione` datetime DEFAULT current_timestamp(),
  `google_id` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dump dei dati per la tabella `utenti`
--

INSERT INTO `utenti` (`id`, `nome`, `cognome`, `email`, `password_hash`, `data_registrazione`, `google_id`) VALUES
(9, 'Giulio', 'Palombo', 'giuni19giu@gmail.com', '$2b$10$EXGneWkJFFA.NK7ewelMRuSQlgFt5geDRENDJbu1l5NSuVrWGijKG', '2026-06-18 14:38:10', '109085055301005508579'),
(10, 'Alessandro', 'Ross', 'a.rossi@gmail.com', '$2b$10$Me0kHVQaX4a/NTYs8LyHoOaOCoAxNTBA9wEVNhvVmN0Ld9KTNTzO6', '2026-06-18 20:29:45', NULL),
(11, 'Cristiano', 'Bianchi', 'c.bianchi1@gmail.com', '$2b$10$gsBucnQlz3rP6XbvZ8eukOKNCQdgOJHiCFRGf8FThTDAtkOKZUcIS', '2026-08-20 17:51:30', NULL),
(13, 'GIULIO', 'PALOMBO', 'g.palombo1@studenti.unipi.it', NULL, '2026-09-07 11:36:38', '108899386854267333072');

--
-- Indici per le tabelle scaricate
--

--
-- Indici per le tabelle `esercitazioni`
--
ALTER TABLE `esercitazioni`
  ADD PRIMARY KEY (`id`),
  ADD KEY `id_materia` (`id_materia`),
  ADD KEY `esercitazioni_ibfk_1` (`id_utente`);

--
-- Indici per le tabelle `esercizi`
--
ALTER TABLE `esercizi`
  ADD PRIMARY KEY (`id`),
  ADD KEY `id_materia` (`id_materia`),
  ADD KEY `id_autore` (`id_autore`),
  ADD KEY `fk_esercizi_tipo_domanda` (`id_tipo_domanda`),
  ADD KEY `idx_esercizio_padre` (`id_esercizio_padre`);

--
-- Indici per le tabelle `esercizi_esercitazioni`
--
ALTER TABLE `esercizi_esercitazioni`
  ADD PRIMARY KEY (`id_esercitazione`,`id_esercizio`),
  ADD KEY `esercizi_esercitazioni_ibfk_2` (`id_esercizio`);

--
-- Indici per le tabelle `esercizi_tag`
--
ALTER TABLE `esercizi_tag`
  ADD PRIMARY KEY (`id_esercizio`,`id_tag`),
  ADD KEY `id_tag` (`id_tag`),
  ADD KEY `id_esercizio` (`id_esercizio`);

--
-- Indici per le tabelle `materie`
--
ALTER TABLE `materie`
  ADD PRIMARY KEY (`id`);

--
-- Indici per le tabelle `opzioni_risposta`
--
ALTER TABLE `opzioni_risposta`
  ADD PRIMARY KEY (`id`),
  ADD KEY `id_esercizio` (`id_esercizio`);

--
-- Indici per le tabelle `permessi_ruoli_utenti`
--
ALTER TABLE `permessi_ruoli_utenti`
  ADD PRIMARY KEY (`id`),
  ADD KEY `id_utente` (`id_utente`,`id_ruolo`,`id_materia`),
  ADD KEY `id_ruolo` (`id_ruolo`),
  ADD KEY `id_materia` (`id_materia`);

--
-- Indici per le tabelle `risorse_corso`
--
ALTER TABLE `risorse_corso`
  ADD PRIMARY KEY (`id`),
  ADD KEY `id_materia` (`id_materia`);

--
-- Indici per le tabelle `risposte_utente`
--
ALTER TABLE `risposte_utente`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `id_utente` (`id_utente`,`id_esercitazione`,`id_esercizio`),
  ADD KEY `id_esercizio` (`id_esercizio`),
  ADD KEY `risposte_utente_ibfk_3` (`id_esercitazione`);

--
-- Indici per le tabelle `ruoli`
--
ALTER TABLE `ruoli`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `nome_ruolo` (`nome_ruolo`);

--
-- Indici per le tabelle `sessions`
--
ALTER TABLE `sessions`
  ADD PRIMARY KEY (`session_id`);

--
-- Indici per le tabelle `storico_punti`
--
ALTER TABLE `storico_punti`
  ADD PRIMARY KEY (`id`),
  ADD KEY `id_esercitazione` (`id_utente`),
  ADD KEY `id_materia` (`id_materia`);

--
-- Indici per le tabelle `tag`
--
ALTER TABLE `tag`
  ADD PRIMARY KEY (`id`),
  ADD KEY `id_materia` (`id_materia`);

--
-- Indici per le tabelle `test_case`
--
ALTER TABLE `test_case`
  ADD PRIMARY KEY (`id`),
  ADD KEY `id_esercizio` (`id_esercizio`);

--
-- Indici per le tabelle `tipi_domanda`
--
ALTER TABLE `tipi_domanda`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `nome_tipo` (`nome_tipo`);

--
-- Indici per le tabelle `tutor_progresso`
--
ALTER TABLE `tutor_progresso`
  ADD PRIMARY KEY (`id_utente`,`id_esercitazione`,`id_esercizio`);

--
-- Indici per le tabelle `utenti`
--
ALTER TABLE `utenti`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`),
  ADD UNIQUE KEY `google_id` (`google_id`);

--
-- AUTO_INCREMENT per le tabelle scaricate
--

--
-- AUTO_INCREMENT per la tabella `esercitazioni`
--
ALTER TABLE `esercitazioni`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=91;

--
-- AUTO_INCREMENT per la tabella `esercizi`
--
ALTER TABLE `esercizi`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2167;

--
-- AUTO_INCREMENT per la tabella `materie`
--
ALTER TABLE `materie`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT per la tabella `opzioni_risposta`
--
ALTER TABLE `opzioni_risposta`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4356;

--
-- AUTO_INCREMENT per la tabella `permessi_ruoli_utenti`
--
ALTER TABLE `permessi_ruoli_utenti`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=9;

--
-- AUTO_INCREMENT per la tabella `risorse_corso`
--
ALTER TABLE `risorse_corso`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT per la tabella `risposte_utente`
--
ALTER TABLE `risposte_utente`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=576;

--
-- AUTO_INCREMENT per la tabella `ruoli`
--
ALTER TABLE `ruoli`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT per la tabella `storico_punti`
--
ALTER TABLE `storico_punti`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=48;

--
-- AUTO_INCREMENT per la tabella `tag`
--
ALTER TABLE `tag`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=623;

--
-- AUTO_INCREMENT per la tabella `test_case`
--
ALTER TABLE `test_case`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2810;

--
-- AUTO_INCREMENT per la tabella `tipi_domanda`
--
ALTER TABLE `tipi_domanda`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT per la tabella `utenti`
--
ALTER TABLE `utenti`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=16;

--
-- Limiti per le tabelle scaricate
--

--
-- Limiti per la tabella `esercitazioni`
--
ALTER TABLE `esercitazioni`
  ADD CONSTRAINT `esercitazioni_ibfk_1` FOREIGN KEY (`id_utente`) REFERENCES `utenti` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `esercitazioni_ibfk_2` FOREIGN KEY (`id_materia`) REFERENCES `materie` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Limiti per la tabella `esercizi`
--
ALTER TABLE `esercizi`
  ADD CONSTRAINT `esercizi_ibfk_1` FOREIGN KEY (`id_materia`) REFERENCES `materie` (`id`),
  ADD CONSTRAINT `esercizi_ibfk_2` FOREIGN KEY (`id_autore`) REFERENCES `utenti` (`id`),
  ADD CONSTRAINT `fk_esercizi_tipo_domanda` FOREIGN KEY (`id_tipo_domanda`) REFERENCES `tipi_domanda` (`id`),
  ADD CONSTRAINT `fk_esercizio_padre` FOREIGN KEY (`id_esercizio_padre`) REFERENCES `esercizi` (`id`) ON DELETE CASCADE;

--
-- Limiti per la tabella `esercizi_esercitazioni`
--
ALTER TABLE `esercizi_esercitazioni`
  ADD CONSTRAINT `esercizi_esercitazioni_ibfk_1` FOREIGN KEY (`id_esercitazione`) REFERENCES `esercitazioni` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `esercizi_esercitazioni_ibfk_2` FOREIGN KEY (`id_esercizio`) REFERENCES `esercizi` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Limiti per la tabella `esercizi_tag`
--
ALTER TABLE `esercizi_tag`
  ADD CONSTRAINT `esercizi_tag_ibfk_1` FOREIGN KEY (`id_esercizio`) REFERENCES `esercizi` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `esercizi_tag_ibfk_2` FOREIGN KEY (`id_tag`) REFERENCES `tag` (`id`);

--
-- Limiti per la tabella `opzioni_risposta`
--
ALTER TABLE `opzioni_risposta`
  ADD CONSTRAINT `opzioni_risposta_ibfk_1` FOREIGN KEY (`id_esercizio`) REFERENCES `esercizi` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Limiti per la tabella `permessi_ruoli_utenti`
--
ALTER TABLE `permessi_ruoli_utenti`
  ADD CONSTRAINT `permessi_ruoli_utenti_ibfk_1` FOREIGN KEY (`id_utente`) REFERENCES `utenti` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `permessi_ruoli_utenti_ibfk_2` FOREIGN KEY (`id_ruolo`) REFERENCES `ruoli` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `permessi_ruoli_utenti_ibfk_3` FOREIGN KEY (`id_materia`) REFERENCES `materie` (`id`);

--
-- Limiti per la tabella `risorse_corso`
--
ALTER TABLE `risorse_corso`
  ADD CONSTRAINT `risorse_fk1` FOREIGN KEY (`id_materia`) REFERENCES `materie` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Limiti per la tabella `risposte_utente`
--
ALTER TABLE `risposte_utente`
  ADD CONSTRAINT `risposte_utente_ibfk_1` FOREIGN KEY (`id_utente`) REFERENCES `utenti` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `risposte_utente_ibfk_2` FOREIGN KEY (`id_esercizio`) REFERENCES `esercizi` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `risposte_utente_ibfk_3` FOREIGN KEY (`id_esercitazione`) REFERENCES `esercitazioni` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Limiti per la tabella `storico_punti`
--
ALTER TABLE `storico_punti`
  ADD CONSTRAINT `storico_punti_ibfk_1` FOREIGN KEY (`id_utente`) REFERENCES `utenti` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `storico_punti_ibfk_2` FOREIGN KEY (`id_materia`) REFERENCES `materie` (`id`);

--
-- Limiti per la tabella `tag`
--
ALTER TABLE `tag`
  ADD CONSTRAINT `tag_ibfk_1` FOREIGN KEY (`id_materia`) REFERENCES `materie` (`id`);

--
-- Limiti per la tabella `test_case`
--
ALTER TABLE `test_case`
  ADD CONSTRAINT `test_case_ibfk_1` FOREIGN KEY (`id_esercizio`) REFERENCES `esercizi` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;

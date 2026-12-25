-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Creato il: Dic 24, 2026 alle 12:51
-- Versione del server: 10.4.32-MariaDB
-- Versione PHP: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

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
(1, 9, 1, '2026-01-10 10:00:00', '2026-01-10 10:30:00', NULL, NULL, 'ESERCITAZIONE', 1),
(2, 9, 2, '2026-01-11 10:00:00', NULL, NULL, NULL, 'ESERCITAZIONE', 0);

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
(30, 'Classe Stash per la gestione di insiemi chiusi e firme', '<p>Si scriva una classe JavaScript <strong>Stash</strong> con il seguente comportamento.</p><ol><li>Una istanza di Stash ha sempre un <em>insieme corrente</em> di elementi, <strong>curr</strong>. Inizialmente, curr è l\'insieme vuoto. Il metodo <strong>add(</strong><em>e</em><strong>)</strong> di Stash aggiunge l\'elemento <em>e</em> all\'insieme corrente.</li><li>Il metodo <strong>close(</strong><em>k</em>) \"chiude\" l\'insieme corrente, e lo associa alla firma <em>k</em> (che è una stringa). L\'insieme viene memorizzato dalla classe in un elenco di insiemi chiusi, <strong>prev</strong> (l\'elenco è inizialmente vuoto), e viene associato alla firma <em>k</em>. Infine, viene stabilito un nuovo curr che è l\'insieme vuoto.</li><li>Il metodo <strong>collect(</strong><em>e</em><strong>)</strong> esamina l\'elenco degli insiemi già chiusi, cercando quelli in cui compare come elemento <em>e</em>, e restituisce un oggetto avente come chiavi le firme associate a tali insiemi, e come valore il numero di insiemi con quella firma che contengono <em>e</em>.</li></ol>', NULL, 'PUBBLICO', 'javascript', 1, '2026-06-20 14:59:59', 9, 1, 0, NULL, NULL, NULL),
(867, 'Carattere della successione', '<p>La successione $\\displaystyle a_n=\\frac{3^n-3^{n\\log n}}{n^n}$, definita per $n\\ge1$,</p>', NULL, 'PUBBLICO', NULL, 2, '2026-08-08 19:24:12', 9, 2, 0, NULL, NULL, NULL),
(1183, 'Carattere della serie', '<p>La somma della serie $\\displaystyle\\sum_{n=0}^{\\infty} \\displaystyle  \\left( \\frac25 \\right)^n$ è</p>', NULL, 'PUBBLICO', NULL, 2, '2026-08-08 19:24:13', 9, 2, 0, NULL, NULL, NULL),
(1241, 'Equazione differenziale', '<p>Sia $y(x)$ la soluzione del problema di Cauchy $\\left\\{\\begin{array}{l}y\'=2y\\arctan x+e^{2x\\arctan x} \\\\\n            \\displaystyle y(1)=e.\\end{array}\\right.$\n    Allora $\\displaystyle\\lim_{x\\to+\\infty}y(x)=$</p>', NULL, 'PUBBLICO', NULL, 2, '2026-08-08 19:24:13', 9, 2, 0, NULL, NULL, NULL),
(1950, 'Carattere dell\'integrale improprio', '<p>$\\displaystyle\\int\\limits_{-1}^1\\frac{\\sqrt{|x|}}{|x|-1}\\,dx$</p>', NULL, 'PUBBLICO', NULL, 2, '2026-08-08 19:24:37', 9, 2, 0, NULL, NULL, NULL),
(2003, 'Matrice hessiana e punti critici', '<p>La funzione $f:\\mathbb{R}^2\\longrightarrow\\mathbb{R}$ definita da $f(x,y)=2x^3-9x^2+12x+(y-1)^2$</p>', NULL, 'PUBBLICO', NULL, 2, '2026-08-08 19:24:37', 9, 2, 0, NULL, NULL, NULL),
(2036, 'Problem Solving su Array', '<p>Sia A un array di interi non nulli e indicizzato da 0 a n-1 che, a partire dal primo elemento, alterna segno positivo e segno negativo (o viceversa), fino a un indice $i^′$ $(0 \\leq i^′ \\leq n-1)$ a partire dal quale si mantiene il segno di $A[i^′]$.<br>Si noti che una delle due porzioni dell’array può essere vuota, ossia $i^′$ può anche essere il primo o l’ultimo elemento dell’array.<br>L\'indice $i\'$ è detto <em>segno</em>. <br><br></p><ol><li><p>Si scriva una funzione <em>verificaSegno(A)</em> che, dato in input un array, verifichi in tempo <strong>lineare</strong> la suddetta proprietà.</p></li><li><p>Si scriva una funzione <em>trovaSegno(A)</em> che, dato un array non vuoto con la suddetta proprietà, restituisca $i\'$ in tempo <strong>logaritmico</strong>.</p></li></ol><p></p>', NULL, 'ESAME', 'javascript', 3, '2026-09-10 21:00:58', 9, 1, 1, NULL, NULL, NULL);

-- --------------------------------------------------------

--
-- Struttura della tabella `esercizi_esercitazioni`
--

CREATE TABLE `esercizi_esercitazioni` (
  `id_esercitazione` int(11) NOT NULL,
  `id_esercizio` int(11) NOT NULL,
  `ordine_esercizio` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dump dei dati per la tabella `esercizi_esercitazioni`
--

INSERT INTO `esercizi_esercitazioni` (`id_esercitazione`, `id_esercizio`, `ordine_esercizio`) VALUES
(1, 30, 1),
(2, 867, 1),
(2, 1183, 2);

-- --------------------------------------------------------

--
-- Struttura della tabella `esercizi_tag`
--

CREATE TABLE `esercizi_tag` (
  `id_esercizio` int(11) NOT NULL,
  `id_tag` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dump dei dati per la tabella `esercizi_tag`
--

INSERT INTO `esercizi_tag` (`id_esercizio`, `id_tag`) VALUES
(30, 55),
(30, 144),
(867, 93),
(1183, 92),
(1241, 91),
(1950, 581),
(2003, 88),
(2003, 575),
(2036, 590),
(2036, 596),
(2036, 607);

-- --------------------------------------------------------

--
-- Struttura della tabella `immagini_esercizi`
--

CREATE TABLE `immagini_esercizi` (
  `id` int(11) NOT NULL,
  `id_immagine` int(11) NOT NULL,
  `id_esercizio` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dump dei dati per la tabella `immagini_esercizi`
--

INSERT INTO `immagini_esercizi` (`id`, `id_immagine`, `id_esercizio`) VALUES
(1, 1, 30);

-- --------------------------------------------------------

--
-- Struttura della tabella `immagini_uploads`
--

CREATE TABLE `immagini_uploads` (
  `id` int(11) NOT NULL,
  `id_utente` int(11) NOT NULL,
  `id_materia` int(11) NOT NULL,
  `nome_file` text NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dump dei dati per la tabella `immagini_uploads`
--

INSERT INTO `immagini_uploads` (`id`, `id_utente`, `id_materia`, `nome_file`) VALUES
(1, 9, 1, 'immagine-esempio.png');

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
(1, 'Materia di esempio 1', 'Descrizione di esempio: esercizi di programmazione con test automatici.', 5, 4, 30, 1),
(2, 'Materia di esempio 2', 'Descrizione di esempio: esercizi a scelta singola.', 10, 11, 10, 1),
(3, 'Materia di esempio 3', 'Descrizione di esempio: progettazione di algoritmi.', 5, 4, 35, 1);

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
(10, 867, '<p>non ha limite</p>', 0),
(11, 867, '<p>tende a $-\\infty$</p>', 1),
(12, 867, '<p>tende a $+\\infty$</p>', 0),
(13, 867, '<p>tende a $0$</p>', 0),
(1274, 1183, '<p>$\\displaystyle\\frac25$</p>', 0),
(1275, 1183, '<p>$+ \\infty$</p>', 0),
(1276, 1183, '<p>$\\displaystyle\\frac23$</p>', 0),
(1277, 1183, '<p>$\\displaystyle\\frac53$</p>', 1),
(1506, 1241, '<p>$e^{\\frac\\pi2}$</p>', 0),
(1507, 1241, '<p>$\\displaystyle\\frac{2e}3$</p>', 0),
(1508, 1241, '<p>$0$</p>', 0),
(1509, 1241, '<p>$+\\infty$</p>', 1),
(3998, 1950, '<p>converge</p>', 0),
(3999, 1950, '<p>diverge negativamente</p>', 1),
(4000, 1950, '<p>diverge positivamente</p>', 0),
(4001, 1950, '<p>non esiste</p>', 0),
(4110, 2003, '<p>ha un punto di massimo locale e uno di minimo locale</p>', 0),
(4111, 2003, '<p>non ha punti stazionari</p>', 0),
(4112, 2003, '<p>ha due punti di sella</p>', 0),
(4113, 2003, '<p>ha un punto di minimo locale e un punto di sella</p>', 1);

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

--
-- Dump dei dati per la tabella `permessi_ruoli_utenti`
--

INSERT INTO `permessi_ruoli_utenti` (`id`, `id_utente`, `id_ruolo`, `id_materia`) VALUES
(1, 9, 2, 1),
(2, 9, 3, NULL);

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
(1, 'Risorsa di esempio', '<p>Contenuto di esempio.</p>', 1);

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

--
-- Dump dei dati per la tabella `risposte_utente`
--

INSERT INTO `risposte_utente` (`id`, `id_utente`, `id_esercizio`, `risposta`, `data_ora`, `id_esercitazione`, `id_partecipazione_esame`, `punteggio`, `test_case_passati`, `test_case_totali`, `esito_test_case`) VALUES
(1, 9, 30, 'class Stash {}', '2026-01-10 10:20:00', 1, NULL, 0.0000, 0, 2, '[]'),
(2, 9, 867, '11', '2026-01-11 10:05:00', 2, NULL, 1.0000, NULL, NULL, NULL);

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
('sessione-di-esempio', 1767225600, '{\"cookie\":{\"originalMaxAge\":604800000,\"expires\":\"2026-01-01T00:00:00.000Z\",\"httpOnly\":true,\"path\":\"/\"}}');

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
(1, 'AGGIUNTA', 'Evento di esempio', 10, '2026-01-10 10:30:00', 1, 9);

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
(55, 'classi', 1, 'PUBBLICO'),
(88, 'Calcolo differenziale in più variabili', 2, 'PUBBLICO'),
(91, 'Equazioni differenziali', 2, 'PUBBLICO'),
(92, 'Serie', 2, 'PUBBLICO'),
(93, 'Successioni', 2, 'PUBBLICO'),
(144, 'appello', 1, 'PUBBLICO'),
(575, 'matrice hessiana', 2, 'PUBBLICO'),
(581, 'Integrali impropri', 2, 'PUBBLICO'),
(590, 'Problem solving su array', 3, 'ESAME'),
(596, 'Problem solving ricorsivo', 3, 'ESAME'),
(607, 'Divide-et-Impera', 3, 'ESAME');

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
(44, 30, '', 'var s=new Stash()\nfor (var e of [5,2,8,2]) s.add(e); s.close(\"fred\")\nfor (var e of [1,4,8,2,11]) s.add(e); s.close(\"mark\")\nfor (var e of [1,2,22]) s.add(e); s.close(\"mary\")\nfor (var e of [13,1,7,11]) s.add(e); s.close(\"mark\")\ns.add(5)\n\nassert.deepEqual(s.collect(2),{fred:1,mark:1,mary:1})\nassert.deepEqual(s.collect(1),{mark:2,mary:1})\nassert.deepEqual(s.collect(17),{})\nassert.deepEqual(s.collect(5),{fred:1})', 1),
(45, 30, '', 'var s=new Stash()\n\"ma che bel castello\".split(\" \").forEach(e=>s.add(e)); s.close(1)\n\"stava bel bello mangiando un gelato\".split(\" \").forEach(e=>s.add(e)); s.close(2)\n\"che gelato bello bello\".split(\" \").forEach(e=>s.add(e)); s.close(1)\n\"un gelato ma bello grosso\".split(\" \").forEach(e=>s.add(e)); s.close(1)\ns.add(\"finis\"); s.add(\"dramatis\")\n\nassert.deepEqual(s.collect(\"bello\"),{1:2,2:1})\nassert.deepEqual(s.collect(\"castello\"),{1:1})\nassert.deepEqual(s.collect(\"pistello\"),{})\nassert.deepEqual(s.collect(\"bel\"),{1:1,2:1})', 1),
(2081, 2036, 'Complessità trovaSegno – logaritmica O(log n)', 'function __genSegno2(n) {\n    const s = Math.floor(n / 2);\n    const A = [];\n    for (let i = 0; i <= s; i++) A.push(i % 2 === 0 ? 1 : -1);\n    const cs = (s % 2 === 0) ? 1 : -1;\n    for (let i = s + 1; i < n; i++) A.push(cs);\n    return A;\n}\nassertArrayComplexity(trovaSegno, \"LOGN\", __genSegno2,\n    [200, 2000, 20000, 200000]);', 1),
(2082, 2036, 'Complessità verificaSegno – lineare O(n)', 'function __genSegno(n) {\n    const s = Math.floor(n / 2);\n    const A = [];\n    for (let i = 0; i <= s; i++) A.push(i % 2 === 0 ? 1 : -1);\n    const cs = (s % 2 === 0) ? 1 : -1;\n    for (let i = s + 1; i < n; i++) A.push(cs);\n    return A;\n}\nassertArrayComplexity(verificaSegno, \"N\", __genSegno);', 1),
(2083, 2036, 'Controllo funzioni native vietate', 'avoidNative__();', 0),
(2084, 2036, 'trovaSegno – indice restituito corretto', '// alternanza fino a idx1, costante da idx2 in poi\nassert.equal(trovaSegno([1,-2,3,4,5]), 2);\nassert.equal(trovaSegno([1,2,3]), 0);\nassert.equal(trovaSegno([1,-2,3,-4]), 3);\nassert.equal(trovaSegno([5]), 0);', 1),
(2085, 2036, 'verificaSegno – array valido e non valido', 'assert.equal(verificaSegno([1,-2,3,4,5]), true);\nassert.equal(verificaSegno([1,2,3]), true);\nassert.equal(verificaSegno([1,-2,3,-4]), true);\nassert.equal(verificaSegno([1,-2,-3,4]), false);', 1);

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

--
-- Dump dei dati per la tabella `tutor_progresso`
--

INSERT INTO `tutor_progresso` (`id_utente`, `id_esercitazione`, `id_esercizio`, `hint_count`, `messaggi_count`, `fase_soluzione_raggiunta`, `updated_at`) VALUES
(9, 1, 30, 1, 2, 0, '2026-01-10 10:15:00');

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
(9, 'Mario', 'Rossi', 'mario.rossi@example.com', NULL, '2026-01-01 10:00:00', NULL);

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
-- Indici per le tabelle `immagini_esercizi`
--
ALTER TABLE `immagini_esercizi`
  ADD PRIMARY KEY (`id`),
  ADD KEY `id_immagine` (`id_immagine`,`id_esercizio`),
  ADD KEY `immagini_esercizi_ibfk_1` (`id_esercizio`);

--
-- Indici per le tabelle `immagini_uploads`
--
ALTER TABLE `immagini_uploads`
  ADD PRIMARY KEY (`id`),
  ADD KEY `id_utente` (`id_utente`),
  ADD KEY `immagini_uploads_ibfk_3` (`id_materia`);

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
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=97;

--
-- AUTO_INCREMENT per la tabella `esercizi`
--
ALTER TABLE `esercizi`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3105;

--
-- AUTO_INCREMENT per la tabella `immagini_esercizi`
--
ALTER TABLE `immagini_esercizi`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=131;

--
-- AUTO_INCREMENT per la tabella `immagini_uploads`
--
ALTER TABLE `immagini_uploads`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=54;

--
-- AUTO_INCREMENT per la tabella `materie`
--
ALTER TABLE `materie`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT per la tabella `opzioni_risposta`
--
ALTER TABLE `opzioni_risposta`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6448;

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
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=588;

--
-- AUTO_INCREMENT per la tabella `ruoli`
--
ALTER TABLE `ruoli`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT per la tabella `storico_punti`
--
ALTER TABLE `storico_punti`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=51;

--
-- AUTO_INCREMENT per la tabella `tag`
--
ALTER TABLE `tag`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=641;

--
-- AUTO_INCREMENT per la tabella `test_case`
--
ALTER TABLE `test_case`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3361;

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
-- Limiti per la tabella `immagini_esercizi`
--
ALTER TABLE `immagini_esercizi`
  ADD CONSTRAINT `immagini_esercizi_ibfk_1` FOREIGN KEY (`id_esercizio`) REFERENCES `esercizi` (`id`),
  ADD CONSTRAINT `immagini_esercizi_ibfk_2` FOREIGN KEY (`id_immagine`) REFERENCES `immagini_uploads` (`id`);

--
-- Limiti per la tabella `immagini_uploads`
--
ALTER TABLE `immagini_uploads`
  ADD CONSTRAINT `immagini_uploads_ibfk_2` FOREIGN KEY (`id_utente`) REFERENCES `utenti` (`id`),
  ADD CONSTRAINT `immagini_uploads_ibfk_3` FOREIGN KEY (`id_materia`) REFERENCES `materie` (`id`);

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

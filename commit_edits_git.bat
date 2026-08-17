@echo off
:: Spostati nella cartella in cui si trova questo file .bat
cd /d "%~dp0"

echo === Inizio aggiornamento GitHub ===

:: 1. Seleziona tutte le modifiche e i nuovi file
git add .

:: 2. Chiede all'utente di inserire una descrizione per la modifica
set /p commit_msg="Inserisci il messaggio per questo aggiornamento: "

:: 3. Crea il commit con il messaggio inserito
git commit -m "%commit_msg%"

:: 4. Recupera le modifiche presenti su GitHub
echo === Recupero modifiche da GitHub ===
git pull --rebase origin main

:: 5. Invia le modifiche su GitHub
echo === Invio modifiche su GitHub ===
git push origin main

echo === Aggiornamento completato! ===
pause
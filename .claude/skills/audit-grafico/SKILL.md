---
name: audit-grafico
description: Come si fa un audit di grafica e usabilità di Fioca sulla copia di prova (misure, temi, telefono, primo avvio) e come si scrive il documento. Da usare quando si chiede di rivedere le schermate, cercare difetti grafici o di usabilità.
---

# Audit grafico

Si guarda sempre una **copia di prova con chat finte**, mai le chat vere. Le regole con cui si giudica sono nella skill `grafica`; qui c'è come si lavora, per non riscoprirlo ogni volta.

## 1. Le copie

1. `npm run prova -- --senza-modello --debug 9335` (skill `prova`): finestra con chat inventate. Poi `node scripts/cdp.mjs` per foto (`shot`), misure (`measure`), `eval` e `reload`; dopo una ricostruzione si ricarica con `reload`.
2. Il primo avvio si vede solo in una **seconda copia** con `daScegliere` e i dati in una cartella dello scratchpad (porta e `LUME_DATI` diversi), mai quella vera.
3. Con `--senza-modello` Ollama è spento apposta: gli stati «modello pronto» e le risposte che arrivano non si vedono, e si dichiara.

## 2. Le misure

- Finestra 1200×800 e 760×760, tema scuro e chiaro (classe `light` sulla radice, o l'aspetto nelle Impostazioni).
- Telefono 390×844 (`shot file.png 390 844`, o il browser integrato sulla pagina della copia), e in **inglese** a 390 px se si toccano i testi.
- **Il giro già pronto:** `E2E_FOTO=1 E2E_FOTO_DIR=<cartella> npx playwright test photos` fotografa le schermate, `photos-cards` le schede sotto le risposte, a 1100, 760 e 390 px nei due temi (`FOTO_LANG=en`, `FOTO_ONLY=phone`). Una schermata nuova si aggiunge lì. Si guardano tutte insieme in un foglio solo, non una per volta.
- Con Playwright WebKit (`node_modules/playwright`, già installato per `e2e`) si fotografa la pagina del telefono in un file.

## 3. Cosa si guarda, in quest'ordine

1. Avvisi ripetuti: la stessa cosa detta più volte.
2. Campo del messaggio e invio: si può scrivere sempre?
3. Tasti: uno solo crema per vista, famiglia `btn`, nessun tasto scritto a mano.
4. Nomi uguali tra Mac e telefono.
5. Stati vuoti: dicono il passo dopo?
6. Errori: dicono cosa fare **da quel dispositivo** (dal telefono non si cambia l'indirizzo del modello).
7. Misure: 36 px, testo 14, testo pieno.
8. Accessibilità: nomi sui tasti con la sola icona, gruppi di opzioni (`radiogroup`) con le frecce, focus.
9. Velocità percepita.

## 4. Cosa si corregge e cosa si propone

- **Si corregge subito**, un commit ciascuno: ciò che viola una regola scritta nella skill `grafica` (tasto senza famiglia, testo sbiadito, misura sbagliata).
- **Si propone**: tutto ciò che cambia aspetto o percorso. Per ogni voce 2 o 3 risposte (A, B, C) e si aspetta il sì.

## 5. Il documento

In `piano/analisi/audit-grafico.md`: data, cosa è stato guardato e cosa no, «Corretti subito» con il commit, poi per ogni problema **Dove**, **Perché è un problema**, le proposte A/B/C. In fondo, un ordine consigliato. Una scelta fatta si segna («G8 A fatto il…»). Le scelte si chiedono con una sola `AskUserQuestion`, una domanda per voce.

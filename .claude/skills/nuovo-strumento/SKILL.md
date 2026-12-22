---
name: nuovo-strumento
description: Come dare al modello di Fioca uno strumento nuovo (o una nuova operazione di uno che c'è) senza rompere la cache di Ollama, la prova degli strumenti e la regola «resta sul computer». Da usare prima di toccare `src/main/reply/` per aggiungere o cambiare uno strumento della chat.
---

# Uno strumento nuovo per il modello

Vale per gli strumenti della chat (`src/main/reply/`). Quelli del Coding stanno in `src/main/coding/tools.ts` e hanno le loro regole in `docs/regole.md#modalità-coding`. Le regole di fondo sono in `AGENTS.md`; qui c'è l'ordine, con quello che la revisione ha trovato mancare più spesso.

## 0. Serve davvero uno strumento nuovo?

Ogni strumento si aggiunge alle istruzioni, che il modello rilegge prima di ogni domanda: 21 strumenti costano già circa 5.200 token (misurato il 17/12/2026). Prima si guarda se basta **una nuova operazione di uno strumento che c'è** (`calcola_data`, `controlla_formato`, `calcola`). Un conto, una data o un formato li fa il programma (`src/shared/exact/`): il modello chiede soltanto.

## 1. La definizione

- In `src/main/reply/<nome>Call.ts`: la definizione (`ToolDef`), `is<Nome>Call` e `run<Nome>Call`. Nome e descrizione in **italiano** (il modello li legge così), codice e commenti in inglese.
- **Il testo è fisso.** Niente data, ora, contatori o nomi che cambiano a ogni messaggio: farebbero rileggere tutta la chat. Un elenco di nomi (fogli, documenti) è ammesso solo se cambia quando si aggiunge un file.
- Nella descrizione si dice **quando** usarlo e quando no («Per un'ora precisa non è lo strumento giusto: usa…»). Se si sovrappone a uno che c'è, si dice quale vince.
- Gli ingressi si controllano con `src/shared/validate.ts`; ogni limite numerico sta in `src/shared/limits.ts`.

## 2. Dove si offre

- Una riga in `src/main/reply/toolList.ts`. **Regola di `AGENTS.md`: in una chat l'elenco può solo crescere.** Uno strumento offerto una volta resta offerto: se non c'è più niente su cui lavorare, risponde «non c'è niente da fare» invece di sparire.
- Se va online: solo con Web acceso, accanto a `ONLINE_TOOL_DEFS` (`onlineCall.ts`), e in `toolCall.ts` risponde «ricerca spenta» se il Web è stato spento.
- Se legge dati di chi usa Fioca (calendario, documenti, chat passate, fogli): si guarda `externalService` (`src/shared/modelLocation.ts`). Con un modello online il dato esce dal computer: o non si offre, o lo dice la riga «Resta sul computer». La revisione l'ha trovato due volte (un foglio che non arrivava a un modello online, una tabella che ci arrivava e non doveva).
- Se disegna una scheda che chiede un clic: sta in `cardTools` e `runCardCall` (`turnSetup.ts`), funziona solo dove si può chiedere (`canAsk`), e l'azione passa dall'IPC della finestra, **mai** da `shared/operations.ts` (`docs/regole.md#schede-che-propongono`).
- Automazioni (`conversation.automatic`), telefono e Telegram: decidere se c'è, e scriverlo nel commento sopra la riga.

## 3. Cosa vede chi usa Fioca

- Una riga di attività mentre lavora (`emit({ type: 'activity', … })`) e un passo nel registro (`ToolTrace`, `src/shared/messageTypes.ts`) che dice cosa è entrato e cosa è uscito.
- Testi nuovi in `src/shared/lingue/it/` **e** `en/`, presi con `computerTexts()` nel momento in cui servono.
- Una riga nel `CHANGELOG.md` sotto «Non ancora uscito», e nella sua pagina di `docs/guida/` (con `docs/en/guide/`) se è una funzione che si usa.

## 4. Esempio e prova

- **Un esempio** in `src/shared/toolExamples.ts`, nella forma `«domanda» → chiama <nome> con {…}`. **Mai** `nome({…})`: gemma4 copia la parentesi nel nome dello strumento e Ollama rifiuta la chiamata (17/12/2026: 0 giuste su 12 così, 12 su 12 riscritte). Lo controlla `test/toolTrial.test.ts`. L'esempio non ripete una domanda della prova.
- **Un caso** in `src/shared/toolTrial/cases.ts`: la domanda, lo strumento atteso per primo, `args` se gli argomenti contano, `quick` se non servono file o chat passate. Se lo strumento nuovo diventa la risposta migliore a un caso che c'è, va per primo nell'elenco e il vecchio resta accettabile.
- Un caso **senza strumenti** quando c'è il rischio che lo chiami a vuoto.
- **Un dato che il modello dimentica nel testo si chiede in un campo suo.** I minuti di una ricetta, chiesti a parole, non c'erano mai; con `passi: [{testo, minuti}]` sempre (22/12/2026). E una scheda deve reggere le forme sbagliate che i modelli scrivono davvero: blocco `json` al posto del nome, chiamata `{"name", "arguments"}`, tutto su una riga (`drawnBlocks.ts`, `toolCallText.ts`).
- Test in `test/` (come `exactTools.test.ts`, `onlineTools.test.ts`): ingressi sbagliati, limiti, testo per lo schermo.

## 5. Prima di dire «fatto»

1. `npm run guardrails`, i test dello strumento e `test/toolTrial.test.ts`.
2. Su Windows cosa fa (anche «non c'è»): si scrive nel commit.
3. **La prova col modello vero si chiede** (il modello resta spento): `npm run prova-strumenti -- <modello> --out <file>`, prima e dopo il cambio, stesso modello. Le risposte giuste non devono calare. Un errore 500 di Ollama nella prova è una chiamata scritta male: si guarda l'esempio e la descrizione prima di tutto.
   Per gli strumenti esatti (`converti`, `calcola_data`, `controlla_formato`) c'è anche `npm run prova-flussi -- <modello>`: domanda, strumento, risposta del programma e parole finali; i flussi stanno in `test/modelFlows/flows.ts`. La scheda sullo schermo si prova con `npm run prova-app` (`e2e/model/`).
4. A fine lavoro `e2e`, `controlla` e il `critic`, come sempre.

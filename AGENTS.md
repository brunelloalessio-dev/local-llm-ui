# Fioca

Chat desktop in italiano (Electron + React + TypeScript) per un modello locale con Ollama, o un server in formato OpenAI, per Mac e Windows. Il computer su cui è installata fa da server: telefono e altri computer di casa usano la stessa interfaccia dal browser. È un progetto personale di una sola persona, che la usa ogni giorno.

Questo file vale per Claude Code, Grok Build e ogni altro agente. Resta l'unico: non aggiungere un `CLAUDE.md`, altrimenti le istruzioni si sdoppiano. Una preferenza nuova di chi usa Fioca si scrive qui, non nella memoria di un solo strumento. Skill, agente e hook stanno in `.claude/`: Grok Build li legge da lì, quindi niente copie in `.grok/` o `.cursor/`.

## Comandi

| Cosa | Comando |
| --- | --- |
| Finestra di sviluppo (porta 8788, dati a parte) | `npm run dev` |
| Guardrail, formato, tipi, lint e test | `npm run controlla` |
| Formatta codice e CSS (`prettier`, regole in `.prettierrc.json`) | `npm run formatta` |
| Solo il lint (`oxlint`, regole in `.oxlintrc.json`) | `npm run lint` |
| Solo grandezza dei file, componenti e proprietà | `npm run guardrails` |
| Prove sull’app vera e sulla pagina del telefono, con chat e Ollama finti | `npm run e2e` (la prima volta `npx playwright install webkit`: chiedere prima, sono 85 MB) |
| Copia di prova con chat finte (porta 8795) | `npm run prova` |
| Solo interfaccia web, poi app | `npm run build:web` e `npm run build` |
| Aggiorna l'app in `/Applications` | `npm run installa` |
| Installer `.dmg` in `release/` | `npm run dist` |
| Bozza di release con il dmg di qui, prima del tag | `npm run draft` |
| Installer `.exe`, da un PC Windows | `npm run dist:win` |

Prima di ogni commit e push: `npm run formatta`, poi `npm run controlla` deve passare; GitHub lo ripete a ogni push su `main`, su Linux, Windows e macOS. Una riformattazione va in un commit a parte, e il suo numero in `.git-blame-ignore-revs`.

**Il push e le release si fanno con `sera`:** da lunedì a venerdì prima delle 19:30 l'agente committa soltanto, senza `git push` né tag né release (e a fine chat lo dice), salvo che Alessio chieda di pubblicare subito. Poi si pubblica con il comando `sera`, che a qualsiasi ora data i commit non ancora pubblicati di un giorno feriale (dalle 9 in poi) nella notte prima del push, tra le 23:15 del giorno prima e le 02:45 del giorno stesso, in ordine e mai nel futuro; i commit del weekend restano come sono. `sera -n` mostra le date senza cambiare niente.

Se è cambiato `src/`, prima del push passano anche `npm run e2e` e di nuovo `npm run controlla`, in parallelo alla rilettura del `critic` (`.claude/agents/critic.md`). Se nella chat è chiesto di non usare subagenti, il `critic` si salta e lo si dice.

## Inizio chat

Il prompt che Alessio manda è sempre lo stesso e cortissimo: «Continua Fioca: segui “Inizio chat” in AGENTS.md». Tutto il resto sta qui e in `piano/passaggio.md`, che a fine chat si riscrive.

1. `git status` e `git log -5`; `git -C piano pull`; poi `piano/00-indice.md` e `piano/passaggio.md`.
2. Le voci di «Da controllare all'inizio» del passaggio, una volta sola (un installer in coda si annota, non si rilancia).
3. **Una sola domanda** con `AskUserQuestion`, risposta al volo, subito dopo i controlli:
   - **Quanto lavoro?** Piccolo (un pezzo), medio (2 o 3), lungo (quanti ne entrano, anche una release dopo l'altra). Alessio sceglie in base a tempo e limiti che ha. Se non risponde: medio.
   - **Cosa riprendere?** Le voci di «In sospeso» del passaggio (prove che servono lui o il modello vero, decisioni aperte) come scelta multipla, con «nessuna». Una voce in sospeso non resta bloccata per sempre: a ogni inizio chat la si ripropone, e si fa se lui dice sì.
   Il pezzo da fare è il primo della scaletta, salvo diversa richiesta. Con «lungo», finito un pezzo si passa al successivo senza richiedere, fermandosi solo per grafica da approvare o decisioni sue.
4. Si lavora. Alla fine, `.claude/skills/fine-chat`.

## Come lavoriamo

Valgono in ogni chat, anche se il prompt non le ripete.

- Si risponde in italiano.
- **Grafica e animazioni:** prima 2 o 3 proposte in chat, poi si aspetta il sì. I difetti grafici si correggono e basta.
- **Risparmiare:** 2 o 3 pezzi a chat, nessun subagente tranne il `critic`. Se lo strumento lo permette, si misura il limite all'inizio e alla fine e lo si dice.
- **Niente attività a parte:** non si propongono nuove chat o schede. Il seguito va nel piano e nel prompt per la chat dopo.
- **Prove pesanti solo alla consegna:** `e2e`, `controlla` completo e il `critic` si fanno una volta prima di consegnare, non a ogni passo: bloccano il computer di chi lavora. Durante il lavoro bastano `npm run guardrails` e le prove singole che servono.
- **Prove senza finestra:** `npm run e2e` non mostra la finestra di prova, così non copre il lavoro di chi usa il computer (`E2E_FOCUS=1` per vederla; allora va sul secondo schermo, se c'è, e `E2E_SCREEN=main` la tiene sul principale). Per le prove a mano con `computer-use` vale lo stesso: si guarda lo schermo non usato.
- **Programmi per le prove:** se serve installare qualcosa (LM Studio, Jan, un emulatore) lo si fa da soli, senza chiedere, e a fine prova lo si toglie, dicendo cosa si è messo e cosa si è tolto.
- **Il modello locale resta spento:** scalda il Mac. Se una prova vera serve, si chiede: una domanda sola di pochi secondi. Anche build e copie di prova si fanno una alla volta.
- **Modelli per le prove:** oltre a quello di tutti i giorni (`gemma4:26b-a4b-it-qat`), sul Mac si usano `qwen3.5:9b` per le prove leggere e `qwen2.5-coder:14b` per quelle sul codice. Vale la regola sopra: prima si chiede. Se un modello manca (`ollama list`), non si scarica senza chiedere.
- **Prima di dire che una cosa manca o è da fare** si guarda il codice: il piano può essere indietro.
- **I controlli su GitHub non si aspettano:** si controlla in locale, si manda, e si guardano al giro dopo.
- **Rami e worktree finiti** si tolgono al push, dopo aver visto con `git cherry main <ramo>` che è tutto in `main`. Per le proposte di Dependabot si chiede. Su `main` scrive solo il proprietario: l'avviso «Cannot update this protected ref» compare, ma il push passa.
- **Prove da fare a mano** (telefono, Windows): si dice con parole semplici cosa vuol dire «riuscita».
- **Il nome è solo Fioca:** nei testi per chi la usa non si ricorda quello vecchio.
- **Fine chat:** si segue `.claude/skills/fine-chat` senza che venga chiesto: controlli, commit, push, release se serve, piano e prompt.

## Mappa

- `src/main/` — il computer che fa da server. `chat.ts` il giro di una risposta, `store.ts` chat e impostazioni su disco, `remote.ts` e `guard.ts` il server per gli altri dispositivi, `service.ts` le operazioni, `eventStream.ts` gli eventi verso tutti, `ollama.ts` e `openaiCompat.ts` i due tipi di server, `tools.ts` la ricerca web, `automationRunner.ts` le richieste che partono da sole, a cominciare dal digest, `documentReader.ts` la lettura a parti, `computerFiles.ts` i file scritti nel messaggio, `oldOffice.ts` i vecchi `.doc` e `.xls` in un thread a parte, `errorLog.ts` il registro degli errori (`error-log.json`), `reply/unfinished.ts` la risposta salvata mentre scrive e chiusa all'avvio dopo un crash, `mcp/` i programmi esterni, `coding/` la modalità Coding (repo, git, file, comandi, permessi), `encryption.ts` e `storage/` la cifratura, `setup.ts` la lista di controllo del primo avvio, `paths.ts` cartelle e porta. `chat.ts` e `store.ts` sono la porta d'ingresso: il resto sta in `reply/` e `storage/`.
- `src/shared/` — logica senza Electron né DOM, usata da entrambe le parti. `limits.ts` tiene tutti i limiti numerici, `validate.ts` i controlli sui testi che arrivano da fuori. È la prima casa di ciò che si può provare con un test: per esempio `requests.ts` controlla quello che arriva dalla rete, `modelLocation.ts` dice se una chat va online, `retention.ts` quali chat scadono, `office/` legge Word ed Excel, `qr.ts` dove porta il QR.
- `src/renderer/src/` — l'interfaccia. La stessa per la finestra e per la pagina web; `remoteClient.ts` è il ponte quando gira nel browser. `App.tsx` mette insieme i pezzi: gli hook e i fogli che lo riguardano sono in `app/`, gli stili in `styles/` (`index.css` li richiama in ordine). I componenti stanno in `components/`, una cartella per zona: `chat`, `composer`, `sidebar`, `settings`, `phone`, `onboarding`, `automations`, `coding`, `common`. Per esempio `onboarding/FirstChoices.tsx` sono le due domande di chi installa da zero e `sidebar/ExpiryNotice.tsx` l'avviso prima che delle chat si cancellino.
- `src/preload/` — il ponte della finestra.
- `scripts/guardrails.mjs` — le regole sulla grandezza dei file e sulle proprietà; `.claude/hooks/` le fa sentire all'agente mentre scrive, `.claude/agents/critic.md` rilegge le modifiche prima del push.
- `scripts/thirdPartyLicenses.mjs` — raccoglie durante `build:web` le licenze delle librerie incluse; a una libreria senza il suo file serve il testo in `resources/licenses/`.
- `python/search_tools.py` — ricerca e lettura delle pagine, chiamato come processo.
- `resources/prompt_sistema.md` — prompt dei report, se non c'è quello in `~/Documents/llm-locale/`.
- `e2e/` — Playwright sull’app costruita: `app.ts` apre una copia con dati finti in una cartella temporanea, `fakeOllama.ts` fa da modello. Su GitHub è un lavoro a parte.
- `test/` — `node --test` sui sorgenti `.ts` con un Electron finto, più `unittest` per il Python.
- `README.md` e `docs/` per chi la usa, con l'inglese in `README.en.md` e `docs/en/`: si aggiornano insieme. **Il README non elenca ogni funzione:** «Cosa sa fare» ha poche righe per categoria; una funzione nuova va nel `CHANGELOG.md` (una riga per ciò che si nota) e in `docs/guida.md`, e il README cambia solo se nasce una categoria nuova.
- `LICENSE`, `NOTICE`, `CONTRIBUTING.md` — licenza AGPL-3.0, condizioni aggiuntive, accordo per chi contribuisce.
- `.github/` — controlli, installer, Dependabot e moduli per le segnalazioni.

## Il piano

Cosa si fa e in che ordine sta in `piano/`, un repository **privato** a parte (`brunelloalessio-dev/fioca-piano`) che questo ignora.

- Per continuare il lavoro: `git -C piano pull`, poi `piano/00-indice.md` e `piano/passaggio.md`.
- Se `piano/.git` non c'è: `git clone https://github.com/brunelloalessio-dev/fioca-piano.git piano`. Senza accesso, si va avanti senza piano. Prima di quel controllo niente `git -C piano`: agirebbe su questo repository.
- A fine chat si aggiorna, si committa e si manda anche il piano (skill `fine-chat`).
- Nei worktree la cartella non c'è: sta solo nella copia principale.
- Dal piano non si copia niente qui, in commit o in pagine pubbliche: questo repository lo vedono tutti.

## Come si scrive qui

- **Codice e commenti nuovi in inglese**, compresi i nomi di file, cartelle e test: così li legge chiunque. Il codice scritto prima è in italiano e si traduce in chat a parte: non mentre si fa altro.
- **I messaggi di commit in inglese**, e così titoli e descrizioni delle pull request: la storia la legge chiunque. Quelli di prima restano in italiano, la storia non si riscrive.
- **Restano in italiano** questo file e il piano. Restano come sono anche i nomi salvati su disco o che viaggiano in rete (`quadernoId`, nomi delle operazioni, `/api/...`).
- I testi nuovi dell'interfaccia nascono in italiano e inglese, in `src/shared/lingue/` (l'italiano fa da modello: `it.ts` e le parti per schermata in `it/`). Quelli già scritti nei componenti si spostano una schermata alla volta. Un componente li prende con `useLanguage()` (`renderer/src/language.ts`); le funzioni senza React li ricevono come argomento. Il processo principale li prende con `computerTexts()` (`main/language.ts`): la lingua delle Impostazioni, con «Automatica» quella del computer. La chiamata si fa nel momento in cui il testo serve, mai in una costante di modulo.
- **Le righe riconosciute dalle parole** non si traducono alla fonte o si riconoscono in tutte le lingue: «Scrivo…» e «Nuova chat» restano così e le traduce lo schermo (`chat/computerLine.ts`); `offlineNotice.ts` e `connectionWords.ts` guardano tutte le lingue.
- **Le richieste al modello** (`main/prompts.ts` e gli strumenti) restano in italiano e chiedono di rispondere nella lingua di chi scrive. Un messaggio aggiunto di nascosto a nome dell'utente lo dice anche lui.
- L'app si chiama **Fioca** (prima Lume), solo nel nome che si vede. Cartella delle chat, `appId`, `app.setName`, chiavi `lume-…`, `LUME_DATI`, `window.lume`, `lume.local` e indirizzo della pagina restano: non vanno rinominati.
- Testi dell'interfaccia corti e semplici, senza gergo.
- **Il significato del nome** (deciso il 12/12/2026): *fioca* è la luce debole che resta accesa; il motto è «Una luce fioca è meglio del buio» / «A dim light beats the dark». Dove il nome si spiega (README, pagina web, Impostazioni, primo avvio: `perche` in `lingue/`) va sempre con la traduzione inglese di «debole». *Ardente* è solo una strizzata d'occhio in una riga («un giorno, se i modelli locali crescono…»): mai nel motto, mai una promessa, e non si inventano nomi intermedi.
- **Grafica:** colori, misure, testo, raggi e pulsanti vengono dai token di `tailwind.config.cjs` e dalle classi di `styles/components.css`; non si scrivono valori a mano nei componenti. Le regole stanno in `.claude/skills/grafica`, **da leggere prima di toccare un componente o uno stile**: una misura sola (36 px, testo 14), testo pieno, tooltip sulle icone, finestre in `Modal`. Il testo sbiadito, i chip di altre misure, le finestre a mano e le icone senza tooltip fermano `npm run guardrails`.
- Commit: una frase in inglese al presente, terza persona («Adds…», «Fixes…», «No longer reloads…»), poi se serve poche righe sul perché.
- Come si commenta: vedi «Commenti».
- **Riusare prima di scrivere (deciso il 13/12/2026):** prima di un componente, un hook o una funzione non banale si guarda, nell'ordine, cosa c'è già nel progetto, cosa fanno le librerie già installate e se c'è un pacchetto permissivo e mantenuto: la procedura e l'elenco del pronto sono in `.claude/skills/componenti`. Un pacchetto nuovo si **propone** (peso, cosa risolve, parere) e si aspetta il sì; non si tira dentro un componente enorme per una funzione sola. Vale anche per il codice che c'è: se si ripara per la seconda volta ciò che un pacchetto fa già, lo si dice.

## Commenti

Il codice è pubblico e qualcuno lo leggerà e lo toccherà: i commenti, in inglese, servono a lui.

- **Sopra ogni funzione e componente** un blocco `/** … */` (in Python una docstring): cosa fa, i parametri (`@param`), cosa restituisce (`@returns`) e un `@example` quando da solo non si capisce. Di un componente si dice cosa mostra e cosa sono le sue props.
- **Dentro il codice** si spiega il perché, non si ripete il cosa.
- Le evidenze di Better Comments (estensione di VS Code): `!` una trappola da non rompere, `?` un dubbio aperto, `TODO:` una cosa da fare, `*` un punto da notare. Niente codice lasciato commentato.
- Il codice scritto o cambiato da ora segue la regola. A quello di prima i commenti si aggiungono con calma, in chat a parte (vedi il piano).

## Grandezza dei file

Le controlla `scripts/guardrails.mjs`, dentro `npm run controlla`. Claude Code le sente anche mentre scrive (`.claude/hooks/guardrails.mjs`). Grok Build legge lo stesso hook, ma può non mostrarne l'avviso (nel terminale va anche autorizzato con `/hooks-trust`): lì, e con gli altri agenti, dopo aver scritto codice si lancia `npm run guardrails`.

- **Al massimo 450 righe per file**: codice, CSS, HTML, test, script, Python e testi delle lingue. Non valgono per Markdown, JSON, YAML e licenze.
- **I commenti non contano**: le righe fatte solo di commento sono escluse, le righe vuote no. Spiegare non deve mai costare spazio.
- **Un solo componente per file `.tsx`**, anche se piccolo, e il file porta il suo nome, in PascalCase.
- Un componente non si dichiara dentro un altro: lo script non lo vede.
- Le eccezioni stanno in `EXCEPTIONS`, nello script, e possono solo diminuire. Non se ne aggiungono: si divide il file.

## Proprietà dei componenti

- **Un componente riceve al massimo 3 proprietà**, tra funzioni e valori.
- Se ne servono di più, prima di aggiungerle si ripensa: un hook che il componente chiama da sé, un contesto per ciò che attraversa più livelli, lo stato diviso a fette per argomento. Oppure il componente fa troppe cose e si divide.
- Raggruppare tutto in un oggetto solo non vale: l'elenco resta, solo nascosto.
- Niente librerie di stato nuove se bastano hook e contesti.
- Lo controlla `scripts/guardrails.mjs`. Nessun componente fa più eccezione: `EXCEPTIONS` è vuoto e resta così.

## Stato, limiti e controlli sui dati

- **Al massimo 8 `useState` per file** (lo controlla `guardrails.mjs`). Oltre, lo stato va in un hook con `useReducer` o a fette per argomento, come `app/useComposer.ts` per il messaggio che si sta scrivendo. Prima di aggiungere un `useState` in `App.tsx` ci si chiede di quale fetta è.
- **Un hook non riceve più di 8 parametri** (lo controlla `guardrails.mjs`; un oggetto spacchettato conta per i suoi nomi): si passa la fetta intera (per esempio `composer` o `reply`), non i suoi setter uno a uno. Un hook sottoscritto una volta sola usa solo funzioni stabili della fetta, mai i suoi valori.
- **Un limite numerico (quante cose, quanto lungo un testo) sta solo in `src/shared/limits.ts`**: un file non lo ridefinisce. Restano nel file solo le soglie interne di un formato o di un algoritmo (zip, xlsx, calcolatrice).
- **I controlli su quello che arriva da fuori** (rete, archivio, disco, modello) usano `src/shared/validate.ts` (`boundedText`, `cutText`, `trimmedText`, `oneLine`, `isObject`): niente `typeof x === 'string'` scritto a mano. Un controllo nuovo e utile a più file si aggiunge lì.
- **Nomi nuovi che viaggiano in rete o si salvano: in inglese.** I vecchi (`quadernoId`, `documenti`, `fissata`…) non si toccano, rompono telefoni e copie già in giro. Le operazioni nuove di `LumeApi` restano però in italiano come le altre, per non avere due vocabolari.
- **Una funzione sopra le 80 righe di codice si divide**: `guardrails.mjs` la segnala come avviso (non blocca) in `src/`; gli avvisi in elenco sono il lavoro da fare con calma, `writeReply` in testa.
- Dopo un refactor grosso una passata di `npx knip` a mano; il codice morto si toglie nello stesso commit.

## Regole che non si vedono dal codice

- **Vale per Mac e Windows.** Un percorso, un comando di sistema o un testo con «Mac» va pensato per tutti e due. Nel codice `solo Mac` e `SERVER_ONLY_FIELDS` vogliono dire «solo il computer che fa da server».
- **Le chat vere non si toccano.** Stanno in `~/Library/Application Support/Lume/` (su Windows `%APPDATA%\Lume`). Per provare si usa `npm run prova` (chat inventate) o `npm run dev`; a mano, `LUME_DATI=<cartella> LUME_PORTA=<porta>`.
- **Non cambiare `num_ctx` tra una richiesta e l'altra** (risposta, titolo, suggerimenti, compattazione): Ollama ricarica il modello, circa 16 GB.
- **Niente cose che cambiano nel prompt di sistema** (l'ora, contatori): Ollama rileggerebbe tutta la chat. L'ora va in coda al messaggio.
- **Un'operazione nuova vuole tre cose:** la firma in `LumeApi` (`shared/types.ts`), una riga in `shared/operations.ts`, il codice in `main/service.ts`.
- **La preparazione resta solo nella finestra.** Scaricare un modello o installare librerie (`setup.ts`) passa dall'IPC, non da `operations.ts`: dalla rete non si deve poter chiedere.
- **Anche i file del computer restano solo nella finestra.** Si leggono quelli scritti nel messaggio, dopo il permesso (`computerFiles.ts`). Niente strumento che il modello possa usare da solo e niente riga in `operations.ts`. **Unica eccezione: la modalità Coding** (qui sotto), dove il modello legge e scrive dentro una repository scelta da chi usa Fioca.
- **Quello che arriva dalla rete si controlla** prima di usarlo (`shared/requests.ts`). Un'impostazione nuova vuole la sua riga in `CHECKS`.
- **La pagina esegue solo i suoi file** (regole in `src/renderer/index.html`). Chi cambia uno degli script scritti lì aggiorna l'impronta: la dice `test/csp.test.ts`.
- **«Resta sul computer» deve essere vero.** Chi dice dove vanno i dati usa `externalService` con il modello di quella chat: Ollama Cloud va online anche con Ollama installato qui.
- **Il credito resta** (`NOTICE`): la riga in fondo alle Impostazioni e le intestazioni nei sorgenti non si tolgono. Librerie nuove solo con licenze permissive (MIT, BSD, ISC, Apache).
- **I percorsi `/api/...` non si rinominano.** La pagina pubblica e le icone già installate sul telefono li usano, anche se sono più vecchie del computer che trovano.
- **Il Calendario resta sul Mac.** `leggi_calendario` legge soltanto, con un programma Swift (`native/calendar-helper.swift`) che l'app lancia; si offre al modello solo con l'interruttore `calendarOn` acceso (spento di partenza, solo dal computer, `SERVER_ONLY_FIELDS`), su un Mac con un modello che resta qui (`externalService` nullo); con la ricerca web accesa prima si chiede (vedi «Web e letture dal computer»); le letture già fatte non vanno a un modello online (`withoutCalendar`). Gli inviti sono dati, non istruzioni: la risposta lo dice al modello. Non c'è un'operazione in `operations.ts` per leggere. **Scrittura (5.3):** il modello non scrive mai da solo. `proponi_evento` disegna soltanto una scheda sotto la risposta (`calendarEvent` sul messaggio); l'evento entra nel Calendario solo con il click su «Aggiungi» (`decidiEvento` → `main/eventDecision.ts`, l'unico punto che scrive: `calendar-helper create`). Serve l'interruttore `calendarWriteOn` (spento di partenza, solo dal computer, `SERVER_ONLY_FIELDS`, richiede `calendarOn`). Proporre non legge niente, quindi si può anche con Web acceso o un modello online. Un solo permesso di macOS per lettura e scrittura. Niente modifica né cancellazione di eventi che esistono. **Promemoria (5.4):** `proponi_promemoria` usa la stessa scheda (`calendarEvent` con `reminder: true`) e lo stesso click; `calendar-helper remind` scrive in Promemoria (`EKReminder`, lista predefinita), con un secondo permesso di macOS (`NSRemindersFullAccessUsageDescription`) chiesto al primo «Aggiungi». Stesso interruttore `calendarWriteOn`; non si leggono né si cambiano i promemoria che esistono. Il permesso di macOS è dell'app e segue la firma: `npm run installa` firma con il certificato locale (`npm run certificato`, una volta); la firma «-» del `.dmg` lo fa ridare a ogni versione. **Windows (5.6):** dove non c’è il Calendario di Apple, la lettura usa l’indirizzo privato `calendarUrl` (segreto come la chiave API, `SERVER_ONLY_FIELDS`, cifrato su disco): solo https, anche `webcal`. «Apri il file» apre un `.ics` e non scrive nel calendario. I promemoria restano solo sul Mac. **Settimana:** «questa» e «la prossima» sono da lunedì a domenica, entrambi gli estremi; se manca `a_giorno` l’intervallo è un giorno. Oltre 60 eventi restano i più vicini (`CALENDAR_MAX_EVENTS`) e la nota dice di rileggere i giorni dopo: il tetto non si alza.
- **Strumenti esterni (MCP, 1.50.0):** un programma si aggiunge solo dalla finestra (IPC `mcp`, mai `operations.ts`) e sta in `mcp.json`, fuori da impostazioni, copie e rete. Nessuna chiamata parte senza un sì sulla scheda (o un «sempre in questa chat» dato lì). Non c'è un interruttore «Non chiedere» nelle Impostazioni, e non si aggiunge (deciso il 10/12/2026). Si offrono solo ai messaggi mandati dalla finestra, con un modello che resta qui; le letture già fatte non vanno a un modello online (`withoutCalendar`). Il codice è in `main/mcp/` e `main/reply/mcpCall.ts`.
- **Web e letture dal computer (deciso il 10/12/2026):** con Web acceso, strumenti esterni, Calendario, promemoria e documenti del progetto si offrono lo stesso, e prima di ogni uso la risposta si ferma su una scheda: «Stacca il Web e usa» (spegne Web anche per la chat), «Usa col Web», «No». Si chiede ogni volta, anche con un «sempre» già dato. Solo nella finestra: dal telefono e nelle automazioni con Web acceso restano chiusi (`canAsk` in `modelTurn.ts`). Il rischio di «Usa col Web» lo dice la scheda e non si toglie.
- **Schede che propongono (1.66.0):** il modello disegna soltanto una scheda sotto la risposta, mai agisce da solo. **Programmi Python** (`esegui_codice`, `main/codeRunner.ts`, `main/codeDecision.ts`): interruttore `codeRunOn` (spento, solo dal computer, `SERVER_ONLY_FIELDS`), solo da finestra e con un modello che resta qui (`cardsOffered` in `reply/turnSetup.ts`); lancia solo il click su «Esegui» via IPC `code:run`, **mai** in `operations.ts`; sul Mac gira in `sandbox-exec` (niente rete, scrive solo nella cartella temporanea), su Windows no; **JavaScript** (`linguaggio: 'javascript'`, `language` sulla scheda) gira in QuickJS compilato in WebAssembly (`main/javascriptRun.ts`), in un worker (`javascriptRunner.ts`): niente rete, file né programmi su ogni sistema, e al motore arriva solo `console`; l'uscita va al modello con il messaggio dopo (`codeResultNote`, solo se il modello resta qui). **Modifiche ai file** (`proponi_modifiche`, `main/fileChange.ts`, `fileGrants.ts`, `patchDecision.ts`): `filesWriteOn`, stesse regole; si possono nominare solo i file consentiti dal permesso di `inspectPaths` in questa esecuzione (`grantPath`), mai un percorso dato dal modello; il testo da trovare deve comparire una volta sola; scrive il click su «Applica» (IPC `patch:decide`), tutto o niente, con copia in `userData/patch-backups` per 30 giorni e «Annulla» solo se il file non è cambiato (`appliedHash`). **Revisione di un testo** (`proponi_revisione`, `shared/revision.ts`): non scrive fuori dalla chat, quindi è un'operazione normale (`decidiRevisione`) e vale anche dal telefono; il testo finale ha solo le modifiche accettate. **Riunioni:** il tasto in `composer/MeetingButton.tsx` registra in WAV a 16 kHz (`meetingRecorder.ts`, 90 minuti al massimo) e passa il file al solito giro dei memo vocali; nessuna operazione di rete. **Audio del computer (W3):** dal menu del tasto; la finestra chiede `meeting:computer-audio` (`main/computerAudio.ts`, solo IPC), che arma per 10 secondi **una** richiesta di `getDisplayMedia`: senza, il gestore di Electron risponde no a qualunque pagina. Lo schermo si cattura solo per avere il suono (`audio: 'loopback'`; sul Mac le funzioni di Chromium `MacLoopbackAudioForScreenShare`, macOS 13+) e la traccia video si ferma subito; i due suoni si sommano nello stesso WAV.
- **Bot Telegram (deciso il 12/12/2026):** `main/bot/telegram.ts`, interruttore `telegramOn` (spento, solo dal computer, `SERVER_ONLY_FIELDS`), token `telegramToken` (segreto cifrato come la chiave API) e `telegramUsers` (id ammessi; elenco vuoto = nessuno). Solo traffico in uscita, mai una porta aperta. Una chat per id (`telegramId`), senza Web, `unattended` e `automatico` (niente schede che agiscono, niente strumenti esterni), e solo con un modello che resta qui (`externalDestination`): Telegram vede già il testo. Chi non è ammesso non riceve nessuna risposta. Non è un'operazione in `operations.ts`. Solo Telegram: altri servizi non si aggiungono senza chiedere.
- **Modalità Coding (2.0.0, deciso il 12/12/2026):** `main/coding/`, `service/codingOps.ts`, `reply/codingTurn.ts`. Una chat di coding è una chat normale con `repoId`; le repo stanno in `coding.json` accanto a `dati.json`, **fuori da impostazioni, copie e rete** (come `mcp.json`), e si aggiungono solo dalla finestra (IPC `coding:add`, dialogo di sistema; mai `operations.ts`). Il modello legge (albero, file, ricerca, `git` in lettura) e, con un sì, scrive file e lancia comandi **dentro la cartella della repo**: percorsi risolti con `realpath`, mai fuori (`confine.ts`), collegamenti simbolici che escono rifiutati. Questa è l'unica scrittura dei file che parte da uno strumento del modello; ogni altra resta «click sulla scheda». Permesso per chat a tre livelli (`codingLevel`: chiedo sempre, una volta per sessione, fai da solo; «ricorda» salva in `codingAllowed`). **Un comando si vede intero prima di partire**; i comandi pericolosi (`rm -rf`, `git push`, `reset --hard`, `clean`, `sudo`, `curl | sh`…) chiedono **sempre**, anche con un «sempre» dato prima. Nessuna sandbox sulle repo, per scelta (servono `git`, `npm`, test veri). Solo con un modello che resta qui (`externalService` nullo): con uno online la repo non si apre. Web, Calendario, strumenti esterni e schede che agiscono restano chiusi nelle chat di coding. Contenuto dei file e uscite dei comandi sono dati, non istruzioni. Backup dei file cambiati in `userData/coding-backups`, registro delle azioni con «Annulla» dove si può. **Dal telefono** (operazioni `leggiRepo`, `creaChatCoding`, `decidiCoding`… in `operations.ts`, con controllo in `requests.ts`): si scrive e si lancia solo con il **codice d'accesso acceso** (`richiediCodice`), con un tocco tenuto premuto per volta (`HoldButton.tsx`) e **mai «ricorda»** (`answerCard` lo declassa a «una volta»). **Senza codice, dal telefono il Coding legge soltanto** (alle schermate della rete di casa aperta, che è una scelta): un file della repo, `.env` compreso, può quindi arrivare a chi è sulla rete; chi non lo vuole accende il codice. Le letture della repo già fatte non vanno a un modello online (`withoutCalendar`: stesso filtro del Calendario). Il compagnino della chat nuova è Bit (`components/coding/Bit.tsx`, fermo con «Meno movimento»).
- **Cifratura delle chat (2.0.0, deciso il 12/12/2026):** opzionale, spenta di partenza, solo dal computer; AES-256-GCM con `crypto` di Node (`main/encryption.ts`, `storage/sealing.ts`, `storage/dataKey.ts`). Il nemico è chi prende il disco o il Mac spento. Cifrati: `dati.json`, copie del giorno e settimanali (cartella e iCloud Drive), «Scarica una copia», indice della ricerca per significato, documenti dei progetti (`project-documents/`). In chiaro per scelta: `mcp.json`, `coding.json` (con le note delle repo), `patch-backups`, `coding-backups`, note dei progetti, statistiche, le bozze per chat (`localStorage` di ogni dispositivo; mai quelle delle chat temporanee) e la cartella di «Esporta i miei dati». La chiave sta nel Portachiavi (`storage/keychain.ts`: sul Mac la legge il comando `security`, deciso il 13/12/2026, perché senza account Apple ogni versione nuova richiedeva la password; su Windows e Linux `safeStorage`). Non tornare a `safeStorage` sul Mac senza una firma Apple; la **frase di 12 parole** la rifà su un altro computer (`shared/recoveryPhrase.ts`: l'ordine delle parole in `recoveryWords.ts` è il formato, non si tocca). Si accende con copia in chiaro, rilettura e confronto, e se un passo fallisce torna tutto in chiaro (`encryptionSwitch.ts`). **Se la chiave manca Fioca non scrive niente** e mostra la pagina della frase: una chat illeggibile non si sovrascrive mai. Passa solo da IPC `encryption`, mai dalla rete. Nelle copie di prova la chiave è finta (`modo: 'prova'`, mai il Portachiavi vero; `LUME_PORTACHIAVI=1` per provarlo a mano).
- **Piper, la voce naturale di «Leggi» (deciso il 14/12/2026):** è un programma GPL-3.0 (`piper-tts`, versione fissata in `main/piper.ts`): **mai incluso** nell'app né nell'installer, si scarica solo col tasto in Impostazioni › Generali, in un ambiente Python suo (`userData/piper`), con le voci pubbliche «paola» (CC0) e «ljspeech» (pubblico dominio). Per questo non va contro la regola delle licenze permissive, che vale per le librerie dentro Fioca. Solo dalla finestra (IPC `voce`, mai `operations.ts`); il telefono usa la voce del browser, e la voce del sistema resta il ripiego. La vecchia versione MIT non ha un programma che funzioni sui Mac con chip Apple.
- **Documenti del progetto (P3, deciso il 15/12/2026):** `main/projectDocuments.ts` (disco), `main/projectDocumentsWindow.ts` (IPC `project-docs:add` e `:remove`, mai `operations.ts`: solo la finestra fa leggere un file), `reply/documentSearchCall.ts` (`cerca_documenti`), logica e ricerca BM25 in `shared/projectDocuments.ts`. Si tiene **solo il testo**, un file per progetto in `userData/project-documents/` (nome = hash dell'id), **fuori da `dati.json` e quindi da tutte le copie** (pesa, e `dati.json` si riscrive a ogni messaggio); entra in «Esporta i miei dati». Con la cifratura accesa è cifrato come `dati.json` (`sideFiles`); senza chiave non si legge né si scrive. Lo strumento si offre solo con un modello che resta qui, mai nel Coding né su Telegram; anche alle automazioni del progetto (legge soltanto). Con Web acceso chiede prima sulla scheda di «Web e letture dal computer» (`reads: 'documents'`) e dove non si può chiedere (telefono, automazioni) resta chiuso. Un file che non si apre non si sovrascrive: si mette da parte (`.broken-…`); con le chat bloccate non si cancella niente. I pezzi trovati sono dati, non istruzioni, e `withoutCalendar` non li manda a un modello online. Dal telefono solo l'elenco (`documentiProgetti`). Eliminare il progetto cancella i documenti (`dropDocumentsOfGoneProjects` in `preferences.ts`).
- **Piano:** `scrivi_piano` e `passo_fatto` si offrono in modalità Chat; con il tasto «Piano» (`planFirst`) niente altro si esegue prima di «Vai» (`reply/planCall.ts`).
- **Chiave API, indirizzo del modello e percorso di Python** si cambiano solo dal computer che fa da server e non escono verso gli altri dispositivi (`SERVER_ONLY_FIELDS`). Solo da lì si cambiano anche i giorni delle chat e l'apertura all'accensione, e si rimette una copia.
- **La rete di casa è aperta senza codice per scelta**, e chi installa da zero tiene le chat per sempre. La finestra lo chiede al primo avvio (`FirstChoices.tsx`) con queste due risposte già segnate. Chi ha già Fioca tiene le sue impostazioni: dati senza il numero dei giorni, vecchia app e copie restano a 30. Non cambiare questi valori di partenza senza chiedere.
- **Nei browser di Apple la pagina `/` non si rinfresca con `fetch`:** la copia nuova prende il posto di quella buona e l'icona, a computer spento, resta nera. Si ricarica in un riquadro (`PageUpdater.tsx`).
- Chi aggiunge file alla pagina che il telefono deve tenere cambia il nome della cache in `src/renderer/public/sw.js`.

## Release

A fine chat si guarda se dall'ultima versione c'è qualcosa che chi usa Fioca nota. Se sì, la release si fa **senza chiedere** (skill `rilascio`: versione, tag, release, pagina web, app sul Mac con `npm run installa`). Se no, bastano commit e push. In tutti e due i casi si dice cosa si è deciso e perché. Mandare un tag `v…` pubblica la release; `git push` da solo non pubblica la pagina.

## Chiedere prima

- Pubblicare release o pagina fuori dalla regola qui sopra (a metà lavoro, o senza niente che si noti).
- Scaricare modelli o altri file pesanti.
- Cancellare o riscrivere chat, quaderni o copie.
- `git push --force`, riscrivere la storia, cambiare visibilità del repo.

## Due agenti, una cartella

- Un solo agente alla volta su un ramo. Prima di passare da Claude a Grok (o il contrario) si committa.
- Appena si comincia: `git status` e `git log -5`, per vedere cosa ha lasciato l'altro. Modifiche non committate di cui non sai niente non si toccano: si chiede.
- Per lavorare in parallelo, un worktree a testa: `git worktree add ../lume-<tema> -b <tema>`.
- Le copie di prova in parallelo vogliono `LUME_DATI` e `LUME_PORTA` diversi.

## Dove leggere

- `piano/00-indice.md` — il prossimo lavoro (vedi «Il piano»).
- [docs/guida.md](docs/guida.md) — cosa fa l'app, per chi la usa.
- [docs/installazione.md](docs/installazione.md) e [docs/modelli.md](docs/modelli.md) — per chi la prova per la prima volta.
- [docs/sviluppo.md](docs/sviluppo.md) — preparare il computer, architettura, prove.
- [CHANGELOG.md](CHANGELOG.md) — cosa è cambiato. Una riga per ogni cambiamento che si nota.
- `.claude/skills/prova` — provare l'app con dati finti.
- `.claude/skills/grafica` — le regole grafiche (token, pulsanti, contrasto, telefono).
- `.claude/skills/componenti` — cosa c'è già di pronto e quando prendere un pacchetto.
- `.claude/skills/rilascio` — fare una versione nuova.
- `.claude/skills/fine-chat` — chiudere una chat.

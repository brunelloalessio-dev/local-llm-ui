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
| Ultima release, ultimi giri su GitHub e `npm audit` in un colpo | `npm run stato` |
| Prove sull’app vera e sulla pagina del telefono, con chat e Ollama finti | `npm run e2e` (la prima volta `npx playwright install webkit`: chiedere prima, sono 85 MB) |
| Prove col modello vero sull’app, dati inventati (chiedere prima) | `npm run prova-app` (`-- -g "125"` per una sola); senza finestra `npm run prova-flussi` |
| Venti carte inventate lette dal modello vero (chiedere prima); con una cartella, carte vere col tipo nel nome (`lettera-1.jpg`) | `npm run prova-carte` (`-- <modello> <cartella>`, `EVERY=4` per farne una su quattro) |
| Cinque tabelle inventate, anche scritte a mano, lette dal modello vero; tre riunioni inventate, con le trappole (chiedere prima) | `npm run prova-tabelle` e `npm run prova-verbali` (`-- <modello>`) |
| Cinque esercizi, un frigo e un menù inventati, letti dal modello vero (chiedere prima) | `npm run prova-foto` (`-- <modello>`) |
| Due capitoli inventati da ripassare, venti file da smistare, sei modifiche al codice da rileggere (chiedere prima) | `npm run prova-ripasso`, `npm run prova-smista`, `npm run prova-rileggi` (`-- <modello>`) |
| Cinque cose inventate da organizzare, preparate dal modello vero (chiedere prima) | `npm run prova-tutto` (`-- <modello>`) |
| Copia di prova con chat finte (porta 8795) | `npm run prova` |
| Solo interfaccia web, poi app | `npm run build:web` e `npm run build` |
| Aggiorna l'app in `/Applications` | `npm run installa` |
| Installer `.dmg` in `release/` | `npm run dist` |
| Bozza di release con il dmg di qui, prima del tag | `npm run draft` |
| Installer `.exe`, da un PC Windows | `npm run dist:win` |

Un hook (`.githooks/pre-push`, attivo con `git config core.hooksPath .githooks`) lancia `npm run controlla` prima di ogni push e lo ferma se è rosso; per saltarlo `SKIP_CONTROLLA=1 git push`. Un commit a metà lavoro rosso non va mandato.

Prima di ogni commit e push: `npm run formatta`, poi `npm run controlla` deve passare; GitHub lo ripete a ogni push su `main`, su Linux, Windows e macOS. Una riformattazione va in un commit a parte, e il suo numero in `.git-blame-ignore-revs`.

**Si manda appena è pronto (deciso il 22/12/2026):** niente orari per commit, push e release, e le date dei commit sono quelle vere. Vale anche per il piano.

Se è cambiato `src/`, prima del push passano anche `npm run e2e` e di nuovo `npm run controlla`, in parallelo alla rilettura del `critic` (`.claude/agents/critic.md`). Se nella chat è chiesto di non usare subagenti, il `critic` si salta e lo si dice.

## Inizio chat

Il prompt che Alessio manda è sempre lo stesso e cortissimo: «Continua Fioca: segui “Inizio chat” in AGENTS.md». Tutto il resto sta qui e in `piano/passaggio.md`, che a fine chat si riscrive. Se Alessio vuole un prompt più lungo, sta in fondo a `passaggio.md` e, quando lo incolla, vale quello.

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
- **Risparmiare:** 2 o 3 pezzi a chat, nessun subagente tranne quelli di `.claude/agents/`, che hanno già modello ed effort giusti (deciso il 23/12/2026): `critic` per la rilettura, `checks` per le prove lunghe, `docs` per CHANGELOG e guide, `release` per le versioni. Non per lavori di due comandi: un agente parte da zero e costa di più. Quelli che non si toccano si lanciano insieme, per fare prima (chiesto il 23/12/2026): per esempio `checks`, `critic` e `docs` alla consegna; `release` va dopo, a controlli verdi. Le prove pesanti restano una alla volta. Se lo strumento lo permette, si misura il limite all'inizio e alla fine e lo si dice.
- **Niente attività a parte:** non si propongono nuove chat o schede. Il seguito va nel piano e nel prompt per la chat dopo.
- **Prove pesanti solo alla consegna:** `e2e`, `controlla` completo e il `critic` si fanno una volta prima di consegnare, non a ogni passo: bloccano il computer di chi lavora. Durante il lavoro bastano `npm run guardrails` e le prove singole che servono.
- **Prove senza finestra:** qui `npm run e2e` non mostra la finestra di prova (su GitHub sì, su Linux e Windows: nascosta, lì disegna un fotogramma al secondo e ogni clic aspetta), così non copre il lavoro di chi usa il computer (`E2E_FOCUS=1` per vederla; allora va sul secondo schermo, se c'è, e `E2E_SCREEN=main` la tiene sul principale). Per le prove a mano con `computer-use` vale lo stesso: si guarda lo schermo non usato.
- **Programmi per le prove:** se serve installare qualcosa (LM Studio, Jan, un emulatore) lo si fa da soli, senza chiedere, e a fine prova lo si toglie, dicendo cosa si è messo e cosa si è tolto.
- **Il modello locale resta spento:** scalda il Mac. Se una prova vera serve, si chiede: una domanda sola di pochi secondi. Anche build e copie di prova si fanno una alla volta.
- **Le prove pesanti si dilazionano (chiesto il 22/12/2026):** una alla volta, con `nice` davanti e una pausa in mezzo; mai build o `e2e` con il modello acceso, e il modello si toglie dalla memoria (`ollama stop`) appena la prova finisce. Il computer lo sta usando qualcuno.
- **Modelli per le prove:** oltre a quello di tutti i giorni (`gemma4:26b-a4b-it-qat`), sul Mac si usano `qwen3.5:9b` per le prove leggere e `qwen2.5-coder:14b` per quelle sul codice. Vale la regola sopra: prima si chiede. Se un modello manca (`ollama list`), non si scarica senza chiedere.
- **Prima di dire che una cosa manca o è da fare** si guarda il codice: il piano può essere indietro.
- **I controlli su GitHub non si aspettano:** si controlla in locale, si manda, e si guardano al giro dopo.
- **Rami e worktree finiti** si tolgono al push, dopo aver visto con `git cherry main <ramo>` che è tutto in `main`. Per le proposte di Dependabot si chiede. Su `main` scrive solo il proprietario: l'avviso «Cannot update this protected ref» compare, ma il push passa.
- **Prove da fare a mano** (telefono, Windows): si dice con parole semplici cosa vuol dire «riuscita».
- **Il nome è solo Fioca:** nei testi per chi la usa non si ricorda quello vecchio.
- **Fine chat:** si segue `.claude/skills/fine-chat` senza che venga chiesto: controlli, commit, push, release se serve, piano e prompt.

## Mappa

- `src/main/` il computer che fa da server (`chat.ts` una risposta, `store.ts` il disco, `service.ts` le operazioni, `reply/`, `storage/`, `coding/`, `mcp/`).
- `src/shared/` logica senza Electron né DOM, usata da tutti e due: la prima casa di ciò che si può provare con un test. Qui `limits.ts` (con `limitsPapers.ts` e `limitsReading.ts`), `validate.ts` e `dayKey.ts` (un giorno come `aaaa-mm-gg`).
- `src/renderer/src/` l'interfaccia, per la finestra e per la pagina web: `app/`, `styles/`, `components/<zona>/`. `src/preload/` è il ponte.
- `e2e/`, `test/`, `scripts/`, `python/`, `resources/`, `native/`.
- `README.md` e `docs/` con l'inglese in `README.en.md` e `docs/en/`: si aggiornano insieme. **Il README non elenca ogni funzione:** una funzione nuova va nel `CHANGELOG.md` e nella sua pagina di `docs/guida/` (con `docs/en/guide/`); il README cambia solo se nasce una categoria.

File per file: [docs/regole.md](docs/regole.md#mappa-completa).

## Il piano

Cosa si fa e in che ordine sta in `piano/` (le idee non ancora scelte in `proposte.md`), un repository **privato** a parte (`brunelloalessio-dev/fioca-piano`) che questo ignora.

- Per continuare il lavoro: `git -C piano pull`, poi `piano/00-indice.md` e `piano/passaggio.md`.
- Se `piano/.git` non c'è: `git clone https://github.com/brunelloalessio-dev/fioca-piano.git piano`. Senza accesso, si va avanti senza piano. Prima di quel controllo niente `git -C piano`: agirebbe su questo repository.
- A fine chat si aggiorna, si committa e si manda anche il piano (skill `fine-chat`).
- Nei worktree la cartella non c'è: sta solo nella copia principale.
- Dal piano non si copia niente qui, in commit o in pagine pubbliche: questo repository lo vedono tutti.

## Come si scrive qui

- **Codice e commenti nuovi in inglese**, compresi i nomi di file, cartelle e test: così li legge chiunque. Il codice è quasi tutto in inglese; quello rimasto in italiano ci resta apposta o si traduce in chat a parte, non mentre si fa altro.
- **I messaggi di commit in inglese**, e così titoli e descrizioni delle pull request: la storia la legge chiunque. Quelli di prima restano in italiano, la storia non si riscrive.
- **Restano in italiano** questo file, `docs/regole.md` e il piano. Restano come sono anche i nomi salvati su disco o che viaggiano in rete (`quadernoId`, nomi delle operazioni, `/api/...`).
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
- **Un limite numerico (quante cose, quanto lungo un testo) sta solo in `src/shared/limits.ts`** (quelli delle carte in `limitsPapers.ts` e quelli di ciò che si fa leggendo un documento in `limitsReading.ts`, che `limits.ts` riesporta: si importa sempre da `limits.ts`): un file non lo ridefinisce. Restano nel file solo le soglie interne di un formato o di un algoritmo (zip, xlsx, calcolatrice).
- **I controlli su quello che arriva da fuori** (rete, archivio, disco, modello) usano `src/shared/validate.ts` (`boundedText`, `cutText`, `trimmedText`, `oneLine`, `isObject`): niente `typeof x === 'string'` scritto a mano. Un controllo nuovo e utile a più file si aggiunge lì.
- **Nomi nuovi che viaggiano in rete o si salvano: in inglese.** I vecchi (`quadernoId`, `documenti`, `fissata`…) non si toccano, rompono telefoni e copie già in giro. Le operazioni nuove di `LumeApi` restano però in italiano come le altre, per non avere due vocabolari.
- **Una funzione sopra le 80 righe di codice si divide**: `guardrails.mjs` la segnala come avviso (non blocca) in `src/`; oggi non ce ne sono.
- Dopo un refactor grosso una passata di `npx knip` a mano; il codice morto si toglie nello stesso commit.

## Regole che non si vedono dal codice

- **Vale per Mac e Windows.** Un percorso, un comando di sistema o un testo con «Mac» va pensato per tutti e due. Il commit di una funzione nuova dice cosa fa su Windows (anche «non c'è»). Nel codice `solo Mac` e `SERVER_ONLY_FIELDS` vogliono dire «solo il computer che fa da server».
- **Le chat vere non si toccano.** Stanno in `~/Library/Application Support/Lume/` (su Windows `%APPDATA%\Lume`). Per provare si usa `npm run prova` (chat inventate) o `npm run dev`; a mano, `LUME_DATI=<cartella> LUME_PORTA=<porta>`.
- **Non cambiare `num_ctx` tra una richiesta e l'altra** (risposta, titolo, suggerimenti, compattazione): Ollama ricarica il modello, circa 16 GB.
- **Niente cose che cambiano nel prompt di sistema** (l'ora, contatori): Ollama rileggerebbe tutta la chat. L'ora va in coda al messaggio.
- **Anche gli strumenti sono prompt:** in Ollama stanno all'inizio della richiesta, e un elenco che cambia fa rileggere tutta la chat (misurato il 17/12/2026: 9,7 s invece di 0,25 in una chat di 9.000 token). In una chat l'elenco può solo crescere; uno strumento che non serve più risponde «non c'è niente da fare» invece di sparire.
- **Un'operazione nuova vuole tre cose:** la firma in `LumeApi` (`shared/types.ts`), una riga in `shared/operations.ts`, il codice in `main/service.ts`.
- **La preparazione resta solo nella finestra.** Scaricare un modello o installare librerie (`setup.ts`) passa dall'IPC, non da `operations.ts`: dalla rete non si deve poter chiedere.
- **Anche i file del computer restano solo nella finestra.** Si leggono quelli scritti nel messaggio, dopo il permesso (`computerFiles.ts`). Niente strumento che il modello possa usare da solo e niente riga in `operations.ts`. **Unica eccezione: la modalità Coding** (qui sotto), dove il modello legge e scrive dentro una repository scelta da chi usa Fioca.
- **Fotografa una finestra (deciso il 22/12/2026):** una foto sola, di una finestra scelta con un click, solo dalla finestra di Fioca. Il modello non può chiederla e non clicca mai. [Tutto](docs/regole.md#fotografa-una-finestra).
- **Quello che arriva dalla rete si controlla** prima di usarlo (`shared/requests.ts`). Un'impostazione nuova vuole la sua riga in `CHECKS`.
- **La pagina esegue solo i suoi file** (regole in `src/renderer/index.html`). Chi cambia uno degli script scritti lì aggiorna l'impronta: la dice `test/csp.test.ts`.
- **«Resta sul computer» deve essere vero.** Chi dice dove vanno i dati usa `externalService` con il modello di quella chat: Ollama Cloud va online anche con Ollama installato qui.
- **Il credito resta** (`NOTICE`): la riga in fondo alle Impostazioni e le intestazioni nei sorgenti non si tolgono. Librerie nuove solo con licenze permissive (MIT, BSD, ISC, Apache).
- **I percorsi `/api/...` non si rinominano.** La pagina pubblica e le icone già installate sul telefono li usano, anche se sono più vecchie del computer che trovano.
- **Il Calendario resta sul Mac.** Si legge solo con l'interruttore acceso e un modello che resta qui. Il modello non scrive mai: disegna una scheda, e l'evento o il promemoria entra solo con il click su «Aggiungi». Niente modifica né cancellazione di ciò che esiste. Le impostazioni si cambiano solo dal computer. [Tutto](docs/regole.md#calendario-e-promemoria).
- **Strumenti esterni (MCP):** si aggiungono solo dalla finestra; nessuna chiamata senza un sì sulla scheda; non c'è «Non chiedere» e non si aggiunge. [Tutto](docs/regole.md#strumenti-esterni).
- **Web e letture dal computer (deciso il 10/12/2026):** con Web acceso, strumenti esterni, Calendario, promemoria e documenti del progetto si offrono lo stesso, e prima di ogni uso la risposta si ferma su una scheda: «Stacca il Web e usa» (spegne Web anche per la chat), «Usa col Web», «No». Si chiede ogni volta, anche con un «sempre» già dato. Solo nella finestra: dal telefono e nelle automazioni con Web acceso restano chiusi (`canAsk` in `modelTurn.ts`). Il rischio di «Usa col Web» lo dice la scheda e non si toglie.
- **Fai tutto (deciso il 23/12/2026):** l’unica scheda in cui un clic fa più azioni. Solo evento, promemoria, lista e messaggio da copiare: niente invii, pagamenti o cancellazioni, e non se ne aggiungono. [Tutto](docs/regole.md#schede-che-propongono).
- **Schede che propongono** (programmi, modifiche ai file, revisione, riunioni): il modello disegna soltanto, agisce il click. Esegui e Applica passano solo dall'IPC della finestra, **mai** da `operations.ts`; il percorso di un file non lo dà il modello. [Tutto](docs/regole.md#schede-che-propongono).
- **Bot Telegram:** spento, solo dal computer, solo id ammessi (elenco vuoto = nessuno), solo traffico in uscita, solo con un modello che resta qui. Altri servizi non si aggiungono senza chiedere. [Tutto](docs/regole.md#bot-telegram).
- **Modalità Coding:** il modello resta **dentro la cartella della repo** e solo se gira qui; scrive e lancia solo dopo un sì, il comando si vede intero, i comandi pericolosi chiedono **sempre**. Le repo si aggiungono solo dalla finestra. Dal telefono si scrive solo con il codice d'accesso, tenendo premuto, mai «ricorda». Niente sandbox e niente strumenti esterni. [Tutto](docs/regole.md#modalità-coding).
- **Cifratura delle chat:** spenta di partenza, solo dal computer. **Se la chiave manca Fioca non scrive niente.** L'ordine delle parole in `recoveryWords.ts` non si tocca; sul Mac non si torna a `safeStorage` senza firma Apple. Nelle prove la chiave è finta. [Tutto](docs/regole.md#cifratura-delle-chat).
- **Piper** (voce di «Leggi») è GPL-3.0: **mai incluso** nell'app né nell'installer, si scarica col tasto, solo dalla finestra. [Tutto](docs/regole.md#piper).
- **Documenti del progetto:** i file si aggiungono solo dalla finestra; dal telefono si può solo fotografare un foglio (deciso il 22/12/2026), che aggiunge un testo nuovo e non sostituisce né toglie niente. Lo stesso vale per lo scontrino di una garanzia (`decidiGaranzia`). Si tiene solo il testo, fuori dalle copie e cifrato con le chat; li cerca solo un modello che resta qui. Un file illeggibile non si sovrascrive. [Tutto](docs/regole.md#documenti-del-progetto).
- **Carte fotografate, contratti e fascicolo (deciso il 23/12/2026):** legge solo un modello che resta qui; il programma ricerca sulla carta ogni data, somma e frase, e quello che non ritrova è in ambra o si butta. Nessuna data arriva a un promemoria senza un clic. Niente pareri legali. Quello che dicono i documenti non va al telefono. [Tutto](docs/regole.md#documenti-del-progetto).
- **Diario (deciso il 24/12/2026):** solo dalla finestra; il suono non si scrive mai e la voce passa solo dall’aiuto del Mac, mai dalla dettatura del browser. Le pagine sono documenti del progetto «Diario» (`diario`), fuori dalle copie; le scadenze non lo leggono. [Tutto](docs/regole.md#diario).
- **Smista i Download (deciso il 23/12/2026):** solo dalla finestra, solo le cartelle scelte lì, solo un modello che resta qui. **Mai cancellare, mai sovrascrivere, mai uscire da quelle cartelle**; il registro per annullare si scrive prima di spostare. Le prove mai nei Download veri. [Tutto](docs/regole.md#smista-i-download).
- **Foglio del mattino (deciso il 23/12/2026):** solo nella finestra e mai in una chat, che arriverebbe al telefono; in rete escono solo il nome della città e la richiesta ai giornali scelti (RSS, dal 24/12/2026); le due righe le scrive solo un modello che resta qui. [Tutto](docs/regole.md#foglio-del-mattino).
- **Piano:** `scrivi_piano` e `passo_fatto` si offrono in modalità Chat; con il tasto «Piano» (`planFirst`) niente altro si esegue prima di «Vai» (`reply/planCall.ts`).
- **Chiave API, indirizzo del modello e percorso di Python** si cambiano solo dal computer che fa da server e non escono verso gli altri dispositivi (`SERVER_ONLY_FIELDS`). Solo da lì si cambiano anche i giorni delle chat e l'apertura all'accensione, e si rimette una copia. **Unica eccezione: un computer associato** con il permesso acceso (qui sotto); percorso di Python, «esegui programmi» e «modifica i file» mai, nemmeno così.
- **Computer associati (deciso il 22/12/2026):** un altro computer di casa entra con un codice a 6 cifre e una chiave sua, su una porta HTTPS a parte che ascolta **solo** se c'è qualcuno di associato o un codice sullo schermo. Permessi spenti di partenza, cambiati solo dal server; i segreti si scrivono e non si leggono mai. Il telefono non guadagna niente. [Tutto](docs/regole.md#computer-associati).
- **La rete di casa è aperta senza codice per scelta**, e chi installa da zero tiene le chat per sempre. La finestra lo chiede al primo avvio (`FirstChoices.tsx`) con queste due risposte già segnate. Chi ha già Fioca tiene le sue impostazioni: dati senza il numero dei giorni, vecchia app e copie restano a 30. Non cambiare questi valori di partenza senza chiedere.
- **Nei browser di Apple la pagina `/` non si rinfresca con `fetch`:** la copia nuova prende il posto di quella buona e l'icona, a computer spento, resta nera. Si ricarica in un riquadro (`PageUpdater.tsx`).
- Chi aggiunge file alla pagina che il telefono deve tenere cambia il nome della cache in `src/renderer/public/sw.js`.

## Release

La fa l'agente `release` (`.claude/agents/release.md`, Sonnet a effort basso, deciso il 23/12/2026): gli si danno il numero e cosa si nota, e poi si controlla il resoconto. Dove non ci sono subagenti si segue la skill a mano.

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

- [docs/regole.md](docs/regole.md) — le regole per zona, per intero: **prima di toccare** Calendario, strumenti esterni, schede, foto di una finestra, Telegram, Coding, cifratura, computer associati, Piper o documenti del progetto.
- [docs/guida.md](docs/guida.md) — cosa fa l'app, per chi la usa: l'indice, e una pagina per compito in `docs/guida/`.
- [docs/installazione.md](docs/installazione.md) e [docs/modelli.md](docs/modelli.md) — per chi la prova per la prima volta.
- [docs/sviluppo.md](docs/sviluppo.md) — preparare il computer, architettura, prove.
- [CHANGELOG.md](CHANGELOG.md) — cosa è cambiato. Una riga per ogni cambiamento che si nota.
- `.claude/skills/prova` — provare l'app con dati finti.
- `.claude/skills/grafica` — le regole grafiche (token, pulsanti, contrasto, telefono).
- `.claude/skills/componenti` — cosa c'è già di pronto e quando prendere un pacchetto.
- `.claude/skills/nuovo-strumento` — dare al modello uno strumento nuovo, con esempio, prova e controllo «resta sul computer».
- `.claude/skills/rilascio` — fare una versione nuova.
- `.claude/skills/fine-chat` — chiudere una chat.

# Sviluppo

Le regole di lavoro (stile, cose da non rompere, cosa chiedere prima) stanno in [AGENTS.md](../AGENTS.md) e non sono ripetute qui.

## Preparare

- Mac con Apple Silicon o PC Windows a 64 bit, Node.js 24, Ollama con un modello.
- Python 3.10 o più recente per la ricerca:

  ```bash
  python3 -m venv ~/Documents/llm-locale/.venv
  ```

  ```bash
  ~/Documents/llm-locale/.venv/bin/python -m pip install -r python/requirements.txt
  ```

  Su Windows, in PowerShell:

  ```powershell
  py -m venv "$env:LOCALAPPDATA\Lume\python"
  ```

  ```powershell
  & "$env:LOCALAPPDATA\Lume\python\Scripts\python.exe" -m pip install -r python/requirements.txt
  ```

- `npm install`

## Lavorare

| Comando | Cosa fa |
| --- | --- |
| `npm run dev` | finestra con ricarica, dati in `Lume Sviluppo`, porta 8788 |
| `npm run prova` | copia con chat finte, porta 8795 |
| `npm run controlla` | guardrail, formato, tipi, lint e test |
| `git config core.hooksPath .githooks` | attiva l'hook `pre-push`: lancia `npm run controlla` prima di ogni push e lo ferma se è rosso (`SKIP_CONTROLLA=1 git push` per saltarlo) |
| `npm run formatta` | formatta codice e CSS con `prettier` (regole in `.prettierrc.json`): da lanciare prima di ogni commit e push |
| `npm run formato` | controlla solo che sia tutto formattato |
| `npm run lint` | solo gli errori che il lint sa trovare (`oxlint`, regole in `.oxlintrc.json`) |
| `npm run e2e` | costruisce l’app, la apre con chat finte e un Ollama finto e percorre le strade principali, dalla finestra e dalla pagina del telefono (la finestra non si mostra; con `E2E_FOCUS=1` si vede, sul secondo schermo se c’è, e `E2E_SCREEN=main` la tiene sul principale). La prima volta: `npx playwright install webkit` (circa 85 MB) |
| `npm run prova-app` | le prove col modello vero sull’app: la apre con dati inventati, un Calendario finto e l’Ollama di questo computer, fa le domande e controlla le schede. `-- -g "125"` per una sola, `MODEL=…` per un altro modello, `SERVER=Jan` o `SERVER="LM Studio"` per quei due server. Carica il modello: si lancia solo quando serve |
| `E2E_FOTO=1 npx playwright test photos` | il giro di fotografie: apre le schermate elencate in `e2e/photoScenes.ts` (finestra a 1000 px, telefono a 390 px, in scuro e chiaro) e salva le immagini in `foto-e2e/`, che git ignora. Non controlla niente: servono per guardare |
| `README_FOTO=<cartella> npx playwright test photos-readme` | le tre fotografie del README |
| `npm run guardrails` | solo le regole sulla grandezza di file e componenti (`scripts/guardrails.mjs`) |
| `npm run installa` | costruisce e sostituisce l'app in `/Applications` (solo Mac) |
| `npm run certificato` | crea (una volta) il certificato locale con cui `installa` firma l'app, così il permesso del Calendario resta |
| `npm run dist` | `.dmg` in `release/` |
| `npm run dist:win` | installer `.exe` in `release/`, da un PC Windows |

Una copia non impacchettata, o avviata con `LUME_DATI`, ha cartella dati, porta e quaderni propri e non si annuncia come `lume.local` (`src/main/paths.ts`).

La pagina servita agli altri dispositivi è quella in `out/web`: dopo un cambiamento all'interfaccia serve `npm run build:web`.

## Com'è fatta

Un solo processo sul computer fa tutto: finestra, chiamate al modello, ricerca, dati e server HTTP sulla 8787.

**Operazioni.** La finestra le chiama via IPC, gli altri dispositivi via HTTP. L'elenco è uno solo (`shared/operations.ts`), il codice è in `main/service.ts`, che sa se chi chiede è il computer stesso o un altro dispositivo.

**Preparazione.** La lista del primo avvio (`main/setup.ts`) scarica il modello con `/api/pull` e crea il Python della ricerca. Passa solo dall'IPC della finestra, di proposito: un dispositivo sulla rete non può far scaricare o installare niente.

**Una risposta.** `main/chat.ts` (il giro è in `main/reply/`) aggiunge il turno, chiama il modello (`ollama.ts` o `openaiCompat.ts`), esegue gli strumenti (la calcolatrice in `shared/calculator.ts`, sempre; la ricerca con `tools.ts` → `python/search_tools.py` a web acceso) fino a otto giri, salva.

**Eventi.** `main/eventStream.ts` li numera e li dà a tutti: la finestra subito, gli altri chiedendo «dal numero N in poi». I pezzi di testo dicono dove vanno (`shared/streamChunks.ts`), così riceverli due volte non raddoppia niente. Se un dispositivo ne ha persi troppi, rilegge lo stato. Dopo un'operazione che cambia qualcosa parte `cambiato`, e ogni schermo rilegge restando sulla sua chat.

**Rete.** Le risposte oltre 1 KB e i file di testo escono compressi. In `assets/` i nomi portano l'impronta del contenuto, quindi il browser li tiene senza richiederli.

**Progetti.** Sono i `quaderni` dei dati: quello base (`personale`) vale per le chat fuori dalle cartelle, gli altri sono progetti. I nomi nei dati non cambiano, per le pagine e le copie più vecchie.

**Contesto.** Ollama riusa la parte di prompt identica alla volta prima. Per questo il prompt di sistema non contiene l'ora e `num_ctx` è uguale in tutte le richieste. Per controllare quanto viene riletto, cercare `prompt eval time` in `~/.ollama/logs/server.log`.

**Sicurezza.**

- `main/guard.ts`: il server risponde solo se chiamato con un nome o un indirizzo di casa, e accetta modifiche solo dalla pagina pubblica o dalla pagina che serve lui.
- `shared/requests.ts`: quello che arriva dalla rete con la forma sbagliata si ignora, non finisce su disco.
- `renderer/index.html`: la pagina esegue solo i file di Fioca e i suoi tre script, riconosciuti dall'impronta (`test/csp.test.ts`).
- `python/search_tools.py`: legge solo indirizzi pubblici, ricontrollati a ogni reindirizzamento.
- `MarkdownView.tsx`: le immagini remote diventano link.
- `main/storage/keychain.ts`: blocca la chiave delle chat cifrate e la chiave del server. Sul Mac con una chiave letta dal comando `security`, su Windows e Linux con `safeStorage`.
- `updater.ts`: il dmg o l'exe scaricato deve avere lo sha256 dichiarato da GitHub.

## Mac e Windows

Il codice è uno solo. Le differenze stanno in pochi punti:

| Cosa | Mac | Windows |
| --- | --- | --- |
| Finestra (`index.ts`) | barra nascosta, resta nel Dock | barra del sistema, resta nell'area di notifica |
| `lume.local` (`mdnsAnnouncer.ts`) | lo annuncia `dns-sd` | risponde Fioca stessa (`shared/mdns.ts`) |
| Python (`paths.ts`) | `~/Documents/llm-locale/.venv` | `%LOCALAPPDATA%\Lume\python` |
| Aggiornamento (`updater.ts`) | sostituisce l'app dal dmg | avvia l'installer |

Il dmg ha una firma «ad hoc» (`identity: "-"`): non toglie l'avviso di macOS, ma evita che l'app risulti danneggiata. L'exe non è firmato.

## Test

`node --test` esegue i sorgenti TypeScript senza compilarli; `test/resolve.mjs` sostituisce Electron con `test/fake-electron.mjs`. Il Python usa `unittest`. Non serve né Ollama né la rete.

Due raccolte di file fanno da prova di regressione senza modello:

- `test/fixtures/replays/`: conversazioni registrate (inventate), con i pezzi che il modello manda giro per giro e cosa deve risultare nella chat. `test/replays.test.ts` le rigioca tutte nel giro vero di una risposta; una conversazione nuova è un file JSON in più.
- `test/fixtures/old-data/`: `dati.json` con la forma delle versioni vecchie. `test/oldData.test.ts` li carica, e `e2e/old-data.spec.ts` apre la finestra su di loro. Non si aggiornano alla forma di oggi: servono proprio così.

La logica che si può provare sta in `src/shared/`. L'interfaccia si prova con `npm run e2e` (`e2e/`, l'app costruita con chat e Ollama finti) e si guarda con `npm run prova`.

Per contare quante volte l'interfaccia si ridisegna mentre arriva una risposta lunga: `node scripts/profileRenders.mjs` (con `--gia-costruita` se `out/profile` è già fresco). Costruisce l'interfaccia con `react-dom/profiling` in una cartella a parte, con 200 chat inventate, e `scripts/profileHook.js` ci mette il gancio di React che conta i componenti disegnati: non fa parte dell'app, e `knip` lo segnala perché lo copia lo script.

GitHub esegue controlli e build a ogni push su `main`, su Linux, Windows e macOS (`.github/workflows/controlli.yml`). Le prove sull’app vera girano divise in tre parti su Linux e Windows (`E2E_SHARD=2/3 npm run e2e` ne rifà una qui) e intere sul Mac: GitHub ha pochi Mac liberi, e un lavoro che non ne trova uno in 15 minuti risulta «cancelled», non per colpa del codice. Un passo a parte segnala gli avvisi sulle librerie. Una volta al mese Dependabot propone gli aggiornamenti (`.github/dependabot.yml`). Gli installer li costruisce `.github/workflows/installer.yml`: a mano, oppure con un tag `v…`, che prepara anche una release in bozza. Prima del tag, `npm run draft` costruisce il dmg sul Mac e lo mette nella bozza: se GitHub non trova un Mac libero, si pubblica quello.

## Pubblicare

La procedura è nella skill [rilascio](../.claude/skills/rilascio/SKILL.md). In breve: l'app si aggiorna dall'ultima release di GitHub, la pagina web si pubblica a parte con Vercel.

La pagina pubblica può essere più vecchia o più nuova del computer che trova: i percorsi `/api/...` restano gli stessi.

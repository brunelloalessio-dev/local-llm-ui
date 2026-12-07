# Lume

Chat desktop per macOS (Apple Silicon). Interfaccia scura, colonna centrale, modello in locale con [Ollama](https://ollama.com) sull'API nativa `POST /api/chat` (così passano `options.num_ctx` e `think`). La ricerca web, se la accendi, usa DuckDuckGo tramite la libreria `ddgs`, senza chiave.

## Base dell'interfaccia

L'interfaccia è scritta per questo progetto, non è un fork. Ho guardato client Ollama con licenza MIT e nessuno era una base adatta: o mancano Vite, TypeScript e Tailwind, o usano l'API compatibile OpenAI (che qui non va bene, perché `num_ctx` e `think` verrebbero ignorati) e una ricerca a pagamento.

Progetti valutati e non usati:

- [sufianetaouil/ollama-chat-desktop](https://github.com/sufianetaouil/ollama-chat-desktop) (MIT) — Electron e React, JavaScript, senza tool calling.
- [abszar/ollama-ui-chat](https://github.com/abszar/ollama-ui-chat) (MIT) — Electron, React e TypeScript, ma Material UI, Create React App e storico solo in `localStorage`.
- [wearetriple/local-llm-desktop](https://github.com/wearetriple/local-llm-desktop) (MIT) — Electron e React, senza ricerca locale.
- [zackledotcom/hellogpt](https://github.com/zackledotcom/hellogpt) (MIT) — Vite e Tailwind, progetto ancora abbozzato.
- [IterationLabz/prism](https://github.com/IterationLabz/prism) (MIT) — stack vicino (Electron, Vite, React, TypeScript, Tailwind), ma parla con l'API compatibile OpenAI e cerca sul web con Tavily.

La logica di ricerca (anni passati tolti dalla query, secondo tentativo con regione `wt-wt` e senza `timelimit`, estrazione del testo della pagina) riprende `digest.py` del kit in `~/Documents/llm-locale`.

## Requisiti

- Mac con Apple Silicon (provato su MacBook Air M5, 24 GB di memoria unificata)
- macOS aggiornato
- [Node.js](https://nodejs.org) 20 o più recente
- [Ollama](https://ollama.com/download) avviato, in ascolto su `http://127.0.0.1:11434`
- Il modello `gemma4:26b-a4b-it-qat` (o un altro modello Ollama con i tool)
- Il kit Python in `~/Documents/llm-locale`, con il virtualenv `.venv` e il pacchetto `ddgs`

Il contesto predefinito è 16384 token. Su 24 GB è il valore di partenza: se il modello non entra in memoria, abbassalo a 8192 dalle impostazioni e chiudi il browser pesante.

## Installazione

Dalla cartella del progetto:

```bash
npm install
npm run dev
```

`npm run dev` apre la finestra in sviluppo (Electron, Vite, ricarica del codice).

Per creare un'immagine disco per Apple Silicon, senza firma (va bene per uso personale):

```bash
npm run dist
```

Il file è `release/Lume-<versione>-arm64.dmg`. Aprilo e trascina **Lume** in Applicazioni.

Le chat e le impostazioni stanno in `~/Library/Application Support/Lume/dati.json`.

## Da un altro computer, sulla stessa rete

Apri [la pagina](https://lume-lemon-eight.vercel.app) mentre Lume è aperto sul Mac e i due computer sono sulla stessa rete Wi-Fi. Chrome cerca il Mac da solo; la prima volta chiede il permesso di vedere la rete locale. Safari quel permesso non lo chiede: dalla pagina si apre `http://lume.local:8787`, sempre lo stesso indirizzo. Da fuori casa non si collega, il modello resta su questo Mac. La prima volta macOS può chiedere di accettare le connessioni in entrata.

## Aprire l'app non firmata

macOS blocca le app senza firma dello sviluppatore.

1. Non usare il doppio clic la prima volta.
2. Nel Finder, tasto destro (o Ctrl-clic) su **Lume** › **Apri**.
3. Nel dialogo, clicca di nuovo **Apri**.

Se macOS dice che l'app è danneggiata o che lo sviluppatore non può essere verificato anche dopo il tasto destro, togli la quarantena nel Terminale e riprova con il tasto destro › Apri:

```bash
xattr -dr com.apple.quarantine "/Applications/Lume.app"
```

L'app non è notarizzata. Non va distribuita: è per questo Mac.

## Come si usa

- **Invio** manda il messaggio. **Maiusc+Invio** va a capo.
- La sidebar a sinistra tiene lo storico: nuova chat, rinomina (doppio clic o menu ···), elimina. Il menu Conversazione ha anche ⌘N.
- **Ricerca web**, accanto all'input, accende gli strumenti `web_search` e `fetch_page`. Le ricerche e le pagine lette compaiono sopra la risposta, come «Ho cercato: …», e si aprono con un clic.
- Il selettore del modello legge `GET /api/tags`. Le modalità sono **Chat**, **Digest notizie**, **Recap** e **Analisi**. Le tre modalità di report usano `~/Documents/llm-locale/prompt_sistema.md` (se c'è; altrimenti la copia inclusa nell'app) e cambiano il tipo di report. La Chat usa le stesse regole di condotta, senza il formato lungo del report. In ogni prompt c'è la data e l'ora di Europe/Rome.
- **Esporta .md**, sotto una risposta finita, salva quel Markdown.
- Il pallino in basso a sinistra dice se Ollama è attivo e se il modello è già in memoria. Se non è caricato, la prima risposta lo carica e può richiedere un minuto.
- Impostazioni (anche ⌘,): URL di Ollama, modello predefinito, `num_ctx`, temperatura, percorso del Python, numero massimo di risultati, interruttore `think`.

Il ciclo di ricerca fa al massimo 8 passaggi. Se il modello risponde vuoto, gli viene chiesto di scrivere la risposta con il materiale che ha già.

## Problemi comuni

**Ollama non è attivo.** Apri l'app Ollama, oppure nel Terminale `ollama serve`. Controlla che l'URL nelle impostazioni sia `http://127.0.0.1:11434`.

**Il modello non è installato.** Il messaggio in chat indica il comando, di solito:

```bash
ollama pull gemma4:26b-a4b-it-qat
```

**Il modello non è caricato / la prima risposta è lenta.** È normale: sono circa 16 GB da portare in memoria. Il pallino resta ambra finché `ollama ps` non mostra il modello. Se Ollama risponde che non c'è memoria, chiudi le altre app e porta `num_ctx` a 8192.

**La ricerca web fallisce.** Nelle impostazioni il Python deve essere l'eseguibile del virtualenv, non il `python3` di sistema:

```text
~/Documents/llm-locale/.venv/bin/python
```

Se manca `ddgs`, dalla cartella del kit:

```bash
source .venv/bin/activate
python -m pip install ddgs
```

Una prova senza il modello:

```bash
~/Documents/llm-locale/.venv/bin/python python/strumenti.py <<'EOF'
{"cmd":"web_search","query":"example domain","max_results":2}
EOF
```

**Risposta vuota o tagliata.** Disattiva `think` se è acceso. Se il contesto è troppo corto per le pagine lette, alza `num_ctx` solo se la memoria regge. Il modello a volte scrive l'anno del suo addestramento nella query: lo script toglie gli anni passati e, se non c'è nulla, riprova senza filtro temporale.

**L'app non si apre dopo il .dmg.** Vedi sopra: tasto destro › Apri, ed eventualmente `xattr`.

**La finestra di sviluppo non si apre.** `npm run dev` va lanciato da un Terminale con accesso allo schermo, non da un ambiente senza finestra. Se la porta di Vite è occupata, chiudi l'altra copia di Lume.

# Sviluppo

Le regole di lavoro (stile, cose da non rompere, cosa chiedere prima) stanno in [AGENTS.md](../AGENTS.md) e non sono ripetute qui.

## Preparare

- Mac con Apple Silicon, Node.js 24, Ollama con un modello.
- Python 3.10 o più recente per la ricerca:

  ```bash
  python3 -m venv ~/Documents/llm-locale/.venv
  ```

  ```bash
  ~/Documents/llm-locale/.venv/bin/python -m pip install -r python/requirements.txt
  ```

- `npm install`

## Lavorare

| Comando | Cosa fa |
| --- | --- |
| `npm run dev` | finestra con ricarica, dati in `Lume Sviluppo`, porta 8788 |
| `npm run prova` | copia con chat finte, porta 8795 |
| `npm run controlla` | tipi e test |
| `npm run installa` | costruisce e sostituisce l'app in `/Applications` |
| `npm run dist` | installer in `release/` |

Una copia non impacchettata, o avviata con `LUME_DATI`, ha cartella dati, porta e quaderni propri e non si annuncia come `lume.local` (`src/main/percorsi.ts`).

La pagina servita agli altri dispositivi è quella in `out/web`: dopo un cambiamento all'interfaccia serve `npm run build:web`.

## Com'è fatta

Un solo processo sul Mac fa tutto: finestra, chiamate al modello, ricerca, dati e server HTTP sulla 8787.

**Operazioni.** La finestra le chiama via IPC, gli altri dispositivi via HTTP. L'elenco è uno solo (`shared/operazioni.ts`), il codice è in `main/servizio.ts`, che sa se chi chiede è il Mac o un altro dispositivo.

**Una risposta.** `main/chat.ts` aggiunge il turno, chiama il modello (`ollama.ts` o `openaiCompat.ts`), esegue gli strumenti di ricerca (`tools.ts` → `python/strumenti.py`) fino a otto giri, salva.

**Eventi.** `main/flusso.ts` li numera e li dà a tutti: la finestra subito, gli altri chiedendo «dal numero N in poi». I pezzi di testo dicono dove vanno (`shared/pezzi.ts`), così riceverli due volte non raddoppia niente. Se un dispositivo ne ha persi troppi, rilegge lo stato.

**Contesto.** Ollama riusa la parte di prompt identica alla volta prima. Per questo il prompt di sistema non contiene l'ora e `num_ctx` è uguale in tutte le richieste. Per controllare quanto viene riletto, cercare `prompt eval time` in `~/.ollama/logs/server.log`.

**Sicurezza.**

- `main/guardia.ts`: il server risponde solo se chiamato con un nome o un indirizzo di casa, e accetta modifiche solo dalla pagina pubblica o dalla pagina che serve lui.
- `python/strumenti.py`: legge solo indirizzi pubblici, ricontrollati a ogni reindirizzamento.
- `MarkdownView.tsx`: le immagini remote diventano link.
- `store.ts`: la chiave del server è cifrata con `safeStorage`.
- `aggiorna.ts`: il dmg scaricato deve avere lo sha256 dichiarato da GitHub.

## Test

`node --test` esegue i sorgenti TypeScript senza compilarli; `test/risolvi.mjs` sostituisce Electron con `test/finto-electron.mjs`. Il Python usa `unittest`. Non serve né Ollama né la rete.

La logica che si può provare sta in `src/shared/`. L'interfaccia non ha test automatici: si guarda con `npm run prova`.

GitHub esegue controlli e build a ogni push su `main` (`.github/workflows/controlli.yml`).

## Pubblicare

La procedura è nella skill [rilascio](../.claude/skills/rilascio/SKILL.md). In breve: l'app si aggiorna dall'ultima release di GitHub, la pagina web si pubblica a parte con Vercel.

La pagina pubblica può essere più vecchia o più nuova del Mac che trova: i percorsi `/api/...` restano gli stessi.

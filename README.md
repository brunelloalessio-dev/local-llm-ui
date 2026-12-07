# Lume

Chat in italiano per un modello che gira sul tuo Mac con [Ollama](https://ollama.com), con ricerca web. La finestra è un'app desktop; il telefono e gli altri computer di casa usano la stessa chat dal browser.

Si può usare anche un server in formato OpenAI (LM Studio, llama.cpp, vLLM, OpenAI, OpenRouter). Se quel server non è sul Mac, le chat escono dal computer.

## Cosa fa

- Risposte che compaiono mentre il modello le scrive, uguali su tutti i dispositivi.
- Ricerca su DuckDuckGo e lettura delle pagine, con le fonti sotto la risposta.
- Una foto e fino a due documenti per messaggio; i documenti lunghi li legge a parti.
- Modalità **Chat**, **Digest notizie**, **Recap**, **Analisi**, e il digest del mattino che si prepara da solo.
- Quaderni con una nota da ricordare, le istruzioni su come rispondere e le fonti preferite.
- Storico sul Mac, con ricerca, copie giornaliere ed esportazione.
- Un indicatore di quanto contesto è occupato, con **Compatta** quando serve.
- Lettura ad alta voce, e dettatura nei browser che la offrono.

## Per partire

Serve un Mac con Apple Silicon.

1. Installa Ollama e scarica il modello di partenza (circa 16 GB):

   ```bash
   ollama pull gemma4:26b-a4b-it-qat
   ```

2. Per la ricerca web prepara il Python, una volta sola, dalla cartella del progetto:

   ```bash
   python3 -m venv ~/Documents/llm-locale/.venv
   ```

   ```bash
   ~/Documents/llm-locale/.venv/bin/python -m pip install -r python/requirements.txt
   ```

   Serve Python 3.10 o più recente.

3. Installa l'app. Dal codice, con Node.js 24:

   ```bash
   npm install
   ```

   ```bash
   npm run installa
   ```

   Oppure da un `.dmg`: vedi [come aprire un'app non firmata](docs/guida.md#aprire-lapp-non-firmata).

## Dal telefono

Sulla stessa Wi-Fi, con Lume aperta sul Mac: su iPhone apri `http://lume.local:8787` in Safari e aggiungilo alla schermata Home; su Android apri [lume-lemon-eight.vercel.app](https://lume-lemon-eight.vercel.app) in Chrome e premi **Installa l'app**. I passi completi sono nella [guida](docs/guida.md#dagli-altri-dispositivi).

La rete di casa è aperta senza codice. Si può chiudere dalle Impostazioni.

## Documentazione

- [Guida](docs/guida.md): tutto quello che fa, e cosa fare se qualcosa non va.
- [Sviluppo](docs/sviluppo.md): com'è fatta e come si lavora sul codice.
- [Cambiamenti](CHANGELOG.md).
- [AGENTS.md](AGENTS.md): le regole per gli agenti che scrivono codice qui.

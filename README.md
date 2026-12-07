# Lume

Chat in italiano per un modello che gira su questo Mac con [Ollama](https://ollama.com). La finestra è l’app desktop. Gli altri computer della stessa rete Wi-Fi usano il browser: il modello resta sul Mac, da fuori casa non si collega.

Versione 1.0.0. L’installer è `release/Lume-1.0.0-arm64.dmg`, per Apple Silicon, senza firma.

## Cosa si può fare

- Scrivere in chat e ricevere la risposta a mano a mano che il modello la genera.
- Tenere lo storico sul Mac: nuova chat, rinomina, elimina.
- Accendere **Web** per cercare su DuckDuckGo e leggere le pagine utili. Le fonti compaiono sopra la risposta.
- Accendere **Ragiona** quando serve un passaggio in più prima della risposta. È più lento.
- Cambiare modalità: **Chat**, **Digest notizie**, **Recap**, **Analisi**. Le tre di report usano il prompt in `~/Documents/llm-locale/prompt_sistema.md`, se c’è, altrimenti la copia dentro l’app.
- Scegliere il modello tra quelli installati in Ollama.
- Esportare una risposta finita in Markdown.
- Aprire le stesse chat da un altro computer di casa, con Chrome o Safari.
- Installarla sul telefono, Android da Chrome e iPhone dalla schermata Home, con la stessa chat.

In ogni richiesta il modello riceve la data e l’ora di Europe/Rome. La ricerca toglie gli anni passati dalla query e, se non trova nulla, riprova senza limite di tempo.

## Su questo Mac

Servono Ollama acceso su `http://127.0.0.1:11434` e un modello, in partenza `gemma4:26b-a4b-it-qat`. Il contesto predefinito è 16384 token. Su un MacBook Air M5 da 24 GB è il valore di partenza: se il modello non entra in memoria, abbassalo a 8192 dalle impostazioni.

Le chat e le impostazioni stanno in `~/Library/Application Support/Lume/dati.json`. Restano sul Mac anche quando le apri dal browser.

Per installare la versione 1, apri `release/Lume-1.0.0-arm64.dmg` e trascina **Lume** in Applicazioni. Prima di aprirla, chiudi la copia di sviluppo: le due non possono stare in ascolto insieme.

## Da un altro computer, sulla stessa rete

Lume deve essere aperto sul Mac, e i due computer sulla stessa Wi-Fi. La prima volta macOS può chiedere di accettare le connessioni in entrata.

- **Chrome.** Apri [lume-lemon-eight.vercel.app](https://lume-lemon-eight.vercel.app). La pagina cerca il Mac da sola. La prima volta il browser chiede di vedere la rete locale: va consentito. Dopo, si collega da sola.
- **Safari.** Safari non chiede quel permesso. Dalla pagina premi **Apri Lume**, oppure vai direttamente a [http://lume.local:8787](http://lume.local:8787). L’indirizzo non cambia.

Da fuori casa la pagina si apre, ma non trova il Mac. Chi è sulla stessa Wi-Fi può usare il modello finché Lume è aperto: non c’è un codice da copiare.

## Dal telefono

La pagina è un’app installabile. Il modello resta sul Mac: il telefono deve essere sulla stessa Wi-Fi e Lume deve essere aperto.

- **Android.** In Chrome apri [lume-lemon-eight.vercel.app](https://lume-lemon-eight.vercel.app) e premi **Installa l’app**, oppure il menu del browser e «Aggiungi a schermata Home» / «Installa app». La prima volta consenti la rete locale. Poi l’icona si collega da sola, come Chrome sul computer. Sullo schermo piccolo lo storico si apre dal menu in alto a sinistra; sotto il messaggio restano modalità, modello, **Web**, **Ragiona** e invio.
- **iPhone.** Safari non lascia che la pagina su Vercel parli con il Mac. Sulla stessa Wi-Fi apri [http://lume.local:8787](http://lume.local:8787), poi Condividi › **Aggiungi a Home**. L’icona è la stessa del Dock. Se ne vedi una vecchia, toglila dalla Home e aggiungila di nuovo. Dalla pagina su Vercel il pulsante **Apri Lume** porta allo stesso indirizzo.

Le chat, le impostazioni e il modello sono quelli del Mac. Dal telefono non si cambia il percorso di Python con una finestra di file: quel campo si modifica dal Mac.

## Come si usa

- **Invio** manda il messaggio. **Maiusc+Invio** va a capo.
- La barra a sinistra tiene lo storico. Il menu Conversazione ha anche ⌘N.
- Il pallino in basso a sinistra dice se Ollama è attivo e se il modello è già in memoria. Se non è caricato, la prima risposta può richiedere un minuto.
- Impostazioni (anche ⌘,): URL di Ollama, modello predefinito, contesto, temperatura, percorso di Python, numero massimo di risultati, ragionamento.

Il ciclo di ricerca fa al massimo 8 passaggi. Se il modello risponde vuoto, gli viene chiesto di scrivere con il materiale che ha già.

## Aprire l’app non firmata

macOS blocca le app senza firma dello sviluppatore.

1. Non usare il doppio clic la prima volta.
2. Nel Finder, tasto destro (o Ctrl-clic) su **Lume** › **Apri**.
3. Nel dialogo, clicca di nuovo **Apri**.

Se macOS dice che l’app è danneggiata anche dopo il tasto destro, togli la quarantena e riprova:

```bash
xattr -dr com.apple.quarantine "/Applications/Lume.app"
```

L’app non è notarizzata. È per questo Mac.

## Rifare l’app da codice

Dalla cartella del progetto, con Node.js 20 o più recente:

```bash
npm install
npm run dev
```

`npm run dev` apre la finestra di sviluppo. Per ricreare l’installer:

```bash
npm run dist
```

La ricerca web usa il Python del kit in `~/Documents/llm-locale` (virtualenv `.venv` e pacchetto `ddgs`), non un servizio a pagamento. L’API è quella nativa di Ollama, `POST /api/chat`, così passano contesto e ragionamento.

## Problemi comuni

**Ollama non è attivo.** Apri l’app Ollama, oppure nel Terminale `ollama serve`. L’URL nelle impostazioni deve essere `http://127.0.0.1:11434`.

**Il modello non è installato.**

```bash
ollama pull gemma4:26b-a4b-it-qat
```

**La prima risposta è lenta.** Sono circa 16 GB da portare in memoria. Il pallino resta ambra finché il modello non compare. Se Ollama dice che non c’è memoria, chiudi le altre app e porta il contesto a 8192.

**La ricerca web fallisce.** Nelle impostazioni il Python deve essere l’eseguibile del virtualenv:

```text
~/Documents/llm-locale/.venv/bin/python
```

Se manca `ddgs`:

```bash
source .venv/bin/activate
python -m pip install ddgs
```

**Il browser non si collega.** Lume deve essere l’app installata, o la finestra di sviluppo, non tutte e due. Chrome va ricaricato se hai appena concesso la rete locale. Safari e iPhone vanno su `http://lume.local:8787`; se vedono ancora la pagina vecchia, ricarica forzatamente. L’app del telefono funziona solo mentre il Mac è acceso e sulla stessa rete.

**L’app non si apre dopo il .dmg.** Tasto destro › Apri, ed eventualmente `xattr`.

**La finestra di sviluppo non si apre.** `npm run dev` va lanciato da un Terminale con accesso allo schermo. Se la porta è occupata, chiudi l’altra copia di Lume.

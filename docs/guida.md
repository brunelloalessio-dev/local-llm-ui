# Guida a Lume

## Il modello

Di partenza Lume parla con Ollama su `http://127.0.0.1:11434` e usa `gemma4:26b-a4b-it-qat` con un contesto di 16384 token. È il valore pensato per un MacBook Air M5 da 24 GB: se il modello non entra in memoria, portalo a 8192.

Il pallino in basso a sinistra dice se Ollama è attivo e se il modello è in memoria. Se non lo è, la prima risposta può richiedere un minuto. **Scarica il modello** lo toglie dalla memoria quando hai finito.

Si possono scegliere gli altri modelli installati in Ollama, compresi quelli di Ollama Cloud dopo `ollama signin` (la chiave resta in Ollama).

In Impostazioni si può passare a un server in formato OpenAI (`/v1`). Per LM Studio di solito è `http://127.0.0.1:1234/v1`, senza chiave. OpenAI e OpenRouter vogliono la chiave: resta sul Mac, cifrata dal Portachiavi, e il telefono non la vede. Se l'indirizzo non è il Mac, le chat escono dal computer e la scritta sotto il riquadro lo dice. Con un server OpenAI il pallino dice solo se risponde, e il ragionamento si vede solo se il server lo manda.

## Scrivere

- **Invio** manda, **Maiusc+Invio** va a capo.
- La penna in alto a destra apre una chat nuova (⌘N). La conversazione di prima sale in faville nella candela, che poi segue il mouse o il dito e si ravviva mentre scrivi. Con «riduci movimento» attivo nel sistema è tutto fermo.
- **Web** è acceso sulle chat nuove. Il modello cerca per fatti e notizie, non per riscrivere o spiegare. I passaggi della ricerca restano sopra la risposta, le fonti sotto. Al massimo 8 passaggi.
- **Ragiona** aggiunge un passaggio prima della risposta. È più lento.
- Modalità e modello stanno nella capsula sotto il riquadro. **Digest notizie**, **Recap** e **Analisi** usano il prompt in `~/Documents/llm-locale/prompt_sistema.md`, se c'è, altrimenti quello dentro l'app.
- Il microfono, accanto a **Ragiona**, detta in italiano con il riconoscimento del browser: dove c'è, la voce può uscire dal computer. **Nella finestra del Mac non funziona**: lì si usa la dettatura di macOS (Impostazioni di Sistema › Tastiera › Dettatura), che scrive nel riquadro come ovunque.

Il modello riceve sempre la data di oggi e l'ora di ogni messaggio (Europe/Rome).

## Allegati

Il **+** allega **Foto** o **Documento**: una foto e fino a due documenti per messaggio. Sul Mac una foto si incolla nel riquadro e un file si trascina sulla chat; dal telefono la foto si scatta o si sceglie.

- La **foto** la guarda il modello in quel messaggio. Resta visibile in chat, ma nei messaggi dopo non la rivede.
- Il **documento** è un PDF o un file di testo, fino a 150.000 caratteri e alle prime 120 pagine. Il suo testo resta nel contesto della chat, quindi si possono fare altre domande.
- Se non entra intero (circa 39.000 caratteri con il contesto predefinito) il riquadro scrive **lo leggo a parti**: il modello prende appunti su ogni parte e risponde da quelli. Ci mette di più, e nei messaggi dopo ricorda gli appunti, non il testo.

## Le risposte

Sull'ultima risposta:

- **Copia**, **Condividi**, **Leggi** (diventa **Stop**), **Esporta .md**.
- **Rifai** ne scrive un'altra e tiene le due precedenti: le frecce passano dall'una all'altra. Il modello ricorda l'ultima.
- Fino a tre continuazioni da toccare, che arrivano un attimo dopo il testo.

Sull'ultimo messaggio tuo c'è **Modifica**: torna nel riquadro e, rimandandolo, la risposta viene sostituita.

Selezionando un passaggio compaiono **Traduci** (italiano ↔ inglese, o verso l'italiano) e **Chiedi su questo**. L'icona accanto alla lente condivide la chat intera; la lente cerca dentro la chat aperta.

Le immagini che il modello cita dalla rete compaiono come link: non si scaricano da sole.

Il Mac scrive una risposta per volta. Quella in corso si vede, e si può fermare, da tutti i dispositivi.

## Il contesto

Sotto il riquadro, sul computer, c'è **contesto N%**: quanto della memoria di lavoro del modello occupa la chat. Dal 70% compare un avviso con **Compatta**: il modello riassume la conversazione e da lì usa il riassunto. I messaggi restano visibili. Con un server in formato OpenAI la percentuale non c'è, perché il limite non si conosce; l'avviso compare solo per chat molto lunghe.

## Il digest

**Digest di oggi**, nello storico o nella schermata vuota, prepara una chat in modalità Digest con la richiesta già scritta.

In Impostazioni, **Digest del mattino** lo fa preparare da solo all'ora scelta. È spento di partenza. Lume deve essere aperta; se il Mac dormiva, parte al risveglio, entro otto ore. Se non riesce riprova ancora due volte. Quando è pronto, **Digest di oggi** apre quello.

Usa le fonti del quaderno selezionato.

## Storico e quaderni

- Rinomina, elimina, **Cerca** per titolo e dentro i messaggi. **Elimina** non chiede conferma.
- **Fissa in cima**: due chat restano sopra le altre e non scadono.
- All'avvio restano le chat toccate negli ultimi 30 giorni (il numero è nelle Impostazioni, 0 le tiene tutte). Le chat vuote si tolgono, tranne quella aperta.

Si possono tenere fino a tre **quaderni** (per esempio Personale, Casa, Lavoro). Le chat nuove usano quello selezionato nello storico. Ognuno ha:

- la **nota**: fatti da ricordare, fino a 20.000 caratteri. Più è lunga, meno contesto resta al dialogo. È anche un file in `~/Documents/llm-locale/quaderni`: **Apri sul Mac** lo apre, e le modifiche salvate vengono rilette;
- la **consegna**: come rispondere, fino a 2.000 caratteri;
- le **fonti**: un sito o un feed per riga, che il digest legge per primi.

Se da una risposta esce un fatto stabile su di te, compare **Tenere in nota?**: **Tieni** lo aggiunge, **No** lo scarta. Niente viene scritto da solo.

## Dove stanno i dati

- Chat e impostazioni: `~/Library/Application Support/Lume/dati.json`, sempre sul Mac.
- Una copia al giorno in `backup/`, accanto; restano le ultime sette. Se il file si rovina, Lume riparte dalla più recente.
- In Impostazioni, **Scarica una copia** salva chat e quaderni; **Rimetti una copia** li sostituisce. Indirizzo del modello, chiave e Python restano quelli del Mac.

## Dagli altri dispositivi

Lume deve essere aperta sul Mac, e il dispositivo sulla stessa Wi-Fi. La prima volta macOS può chiedere di accettare connessioni in entrata.

**Computer.** In Chrome apri [lume-lemon-eight.vercel.app](https://lume-lemon-eight.vercel.app) e consenti l'accesso alla rete locale: cerca il Mac da sola. Safari non chiede quel permesso: vai su [http://lume.local:8787](http://lume.local:8787).

**iPhone.** L'icona va creata da `lume.local`, non dalla pagina pubblica.

1. In **Safari** apri `http://lume.local:8787` e aspetta di vedere la chat.
2. **Condividi** › **Aggiungi a Home**, poi conferma.
3. Apri Lume dall'icona.

Aperta dall'icona restano solo l'ora e la batteria. Se vedi ancora i tasti di Safari, o l'icona ha un bordo bianco, toglila e rifai i passi.

**Android.** In **Chrome** apri [lume-lemon-eight.vercel.app](https://lume-lemon-eight.vercel.app), premi **Installa l'app** (o dal menu «Aggiungi a schermata Home») e consenti la rete locale.

**Sul telefono.** Lo storico si apre dal menu in alto a sinistra o trascinando verso destra. **Condividi** apre il foglio di sistema, o copia il testo. Con l'iPhone in silenzioso **Leggi** non si sente. Se il Mac è in stop o Lume è chiusa compare **Il Mac non risponde**; un messaggio non partito resta in attesa e parte da solo.

Dal telefono si cambiano quasi tutte le impostazioni; Python, indirizzo del modello, tipo di server e chiave solo dal Mac.

### Chi può entrare

Di partenza chiunque sia sulla tua Wi-Fi può aprire Lume, e quindi leggere le chat. In Impostazioni:

- **Solo questo Mac**: gli altri dispositivi non la trovano più.
- **Codice per gli altri dispositivi**: serve il link copiato dal Mac.

### Da fuori casa

Così com'è, da fuori non si collega. Si può fare con [Tailscale](https://tailscale.com), una rete privata tra i tuoi dispositivi: **non è stato provato**.

1. Installa Tailscale sul Mac e sul telefono, con lo stesso account.
2. Sul telefono apri `http://NOME-DEL-MAC:8787` (il nome è quello che Tailscale mostra; vanno bene anche il nome `.ts.net` o l'indirizzo `100.…`).
3. Il Mac deve essere acceso, non in stop, con Lume aperta.

Non aprire la porta 8787 sul router: Lume non è fatta per stare su internet. La pagina pubblica non raggiunge il Mac da fuori, va usato l'indirizzo qui sopra.

## Aggiornamenti

All'apertura, e da **Lume › Cerca aggiornamenti…**, l'app installata guarda se su GitHub c'è una release più nuova. Se c'è, chiede conferma, scarica, controlla il file, si sostituisce e si riapre. Le chat non si toccano.

Chi ha il codice aggiorna con `git pull` e `npm run installa`.

Sul telefono, dopo un aggiornamento può comparire **Aggiorna Lume**. Se non compare, chiudi Lume dall'elenco delle app aperte e riaprila dall'icona.

## Aprire l'app non firmata

Lume non è firmata né notarizzata, quindi macOS la blocca la prima volta.

1. Nel Finder, tasto destro su **Lume** › **Apri**, poi di nuovo **Apri**.
2. Se dice che è danneggiata:

   ```bash
   xattr -dr com.apple.quarantine "/Applications/Lume.app"
   ```

## Problemi comuni

**Ollama non è attivo.** Apri l'app Ollama, o `ollama serve` nel Terminale. L'URL in Impostazioni è `http://127.0.0.1:11434`.

**Il modello non è installato.** `ollama pull gemma4:26b-a4b-it-qat`

**La prima risposta è lenta.** Sono circa 16 GB da caricare. Se Ollama dice che non c'è memoria, chiudi altre app o porta il contesto a 8192.

**La ricerca web non va.** In Impostazioni il Python deve essere `~/Documents/llm-locale/.venv/bin/python`. Se manca la libreria, dalla cartella del progetto:

```bash
~/Documents/llm-locale/.venv/bin/python -m pip install -r python/requirements.txt
```

**Il browser non si collega.** Controlla che Lume sia aperta, che i dispositivi siano sulla stessa Wi-Fi e che **Solo questo Mac** sia spento. Se è acceso il codice, apri il link copiato dal Mac. Chrome va ricaricato dopo aver concesso la rete locale. Se `lume.local` non risponde subito dopo un cambio di rete, aspetta qualche secondo.

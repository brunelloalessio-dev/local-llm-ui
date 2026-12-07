# Lume

Chat in italiano per un modello che gira su questo Mac con [Ollama](https://ollama.com), oppure su un server in formato OpenAI: LM Studio, llama.cpp, vLLM, OpenAI, OpenRouter. La finestra è l’app desktop. Gli altri computer della stessa rete Wi-Fi usano il browser. Con Ollama sul Mac, da fuori casa non si collega. Se l’indirizzo del server non è il Mac, le chat escono dal computer.

Versione 1.7.0. L’installer è `release/Lume-1.7.0-arm64.dmg`, per Apple Silicon, senza firma. Dalla 1.1.0 in poi l’app installata cerca da sola una versione più nuova.

## Cosa si può fare

- Scrivere in chat e ricevere la risposta a mano a mano che il modello la genera.
- Aprire una chat nuova dal tasto in alto a destra, senza passare dallo storico.
- Allegare una foto e fino a due documenti nello stesso messaggio. Il modello li guarda insieme al testo. Dal telefono la foto si scatta o si sceglie. Sul Mac una foto si incolla nel riquadro e un file si trascina sulla chat.
- Tenere lo storico sul Mac: nuova chat, rinomina, elimina, cerca per titolo e dentro i messaggi. Due chat si possono fissare in cima: restano lì e non scadono con i giorni.
- Modificare l’ultimo messaggio, rifare l’ultima risposta, copiarla, condividerla o sentirla letta ad alta voce. Rifai tiene le due risposte precedenti: si scorre dall’una all’altra. In alto, la chat intera si condivide. L’esportazione in Markdown resta.
- Dettare il messaggio, in italiano, dal microfono accanto a invio.
- Cercare su DuckDuckGo e leggere le pagine utili. **Web** è acceso sulle chat nuove: il modello lo usa per fatti e notizie, e risponde subito quando non serve. I passaggi della ricerca restano sopra la risposta; sotto, le fonti sono link.
- Accendere **Ragiona** quando serve un passaggio in più prima della risposta. È più lento.
- Cambiare modalità: **Chat**, **Digest notizie**, **Recap**, **Analisi**. Le tre di report usano il prompt in `~/Documents/llm-locale/prompt_sistema.md`, se c’è, altrimenti la copia dentro l’app. **Digest di oggi** apre una chat in quella modalità con la richiesta già scritta.
- Scegliere il modello tra quelli installati in Ollama, oppure tra quelli di un server in formato OpenAI. Ollama Cloud, dopo `ollama signin`, compare nell’elenco di Ollama: la chiave resta in Ollama, non nell’app.
- Esportare una risposta finita in Markdown, oppure copiarla. Sul telefono la copia è quella che funziona.
- Aprire le stesse chat da un altro computer di casa, con Chrome o Safari.
- Installarla sul telefono, Android da Chrome e iPhone dalla schermata Home, con la stessa chat.

In ogni richiesta il modello riceve la data e l’ora di Europe/Rome. La ricerca toglie gli anni passati dalla query e, se non trova nulla, riprova senza limite di tempo.

## Su questo Mac

Il punto di partenza è Ollama acceso su `http://127.0.0.1:11434` e un modello, in partenza `gemma4:26b-a4b-it-qat`. Il contesto predefinito è 16384 token. Su un MacBook Air M5 da 24 GB è il valore di partenza: se il modello non entra in memoria, abbassalo a 8192 dalle impostazioni.

In Impostazioni si può passare a un server `/v1`. Per LM Studio l’indirizzo di solito è `http://127.0.0.1:1234/v1`; la chiave si lascia vuota. OpenAI e OpenRouter vogliono la chiave: sta solo sul Mac, il telefono non la vede. Se l’indirizzo non è il Mac, le chat escono dal computer. **Ragiona** è il flag di Ollama; su un server OpenAI il ragionamento si vede solo se il server lo manda. **Scarica il modello** vale per Ollama.

Le chat e le impostazioni stanno in `~/Library/Application Support/Lume/dati.json`. Restano sul Mac anche quando le apri dal browser.

Per installare, apri `release/Lume-1.7.0-arm64.dmg` e trascina **Lume** in Applicazioni. Prima di aprirla, chiudi la copia di sviluppo: le due non possono stare in ascolto insieme.

All’apertura, e dal menu **Lume › Cerca aggiornamenti…**, l’app chiede a GitHub se c’è una release più nuova con un dmg per Apple Silicon. Se c’è, chiede conferma, scarica, sostituisce `/Applications/Lume.app`, toglie la quarantena e si riapre. Le chat non si toccano. La 1.0.0 non sa farlo: quella va sostituita a mano una volta, con questo dmg.

## Da un altro computer, sulla stessa rete

Lume deve essere aperto sul Mac, e i due computer sulla stessa Wi-Fi. La prima volta macOS può chiedere di accettare le connessioni in entrata.

- **Chrome.** Apri [lume-lemon-eight.vercel.app](https://lume-lemon-eight.vercel.app). La pagina cerca il Mac da sola. La prima volta il browser chiede di vedere la rete locale: va consentito. Dopo, si collega da sola.
- **Safari.** Safari non chiede quel permesso. Dalla pagina premi **Apri Lume**, oppure vai direttamente a [http://lume.local:8787](http://lume.local:8787). L’indirizzo non cambia.

Da fuori casa la pagina si apre, ma non trova il Mac. Sulla stessa Wi-Fi la rete resta aperta e senza codice. In Impostazioni, spente di default, ci sono due scelte. **Solo questo Mac** fa ascoltare Lume solo sul computer: telefono e altri computer non la trovano più. **Codice per gli altri dispositivi** chiede il link copiato dal Mac; senza quel link la chat non si apre. La ricerca del Mac continua a funzionare.

## Dal telefono

La pagina si installa come app. Il telefono deve essere sulla stessa Wi-Fi e Lume deve essere aperto sul Mac. Con Ollama il modello resta sul Mac; se in Impostazioni il server è fuori dal Mac, le chat escono dal computer. Le chat sono le stesse.

iPhone e Android non si installano dallo stesso indirizzo. Su iPhone l’icona va creata da `lume.local`. L’indirizzo pubblico, aperto da iPhone, non raggiunge il Mac.

### iPhone

1. Sul Mac, Lume è aperto. Il telefono è sulla stessa Wi-Fi.
2. Apri **Safari** e vai a [http://lume.local:8787](http://lume.local:8787). Aspetta di vedere la chat: vuol dire che il Mac risponde.
3. Premi **Condividi** (il quadrato con la freccia), poi **Aggiungi a Home**.
4. Lascia il nome Lume e conferma.
5. Apri **Lume dall’icona** appena creata.

Aperta dall’icona, restano solo l’ora e la batteria di iPhone. I tasti di Safari (indietro, condividi, ricarica) non ci sono, e la barra di scrittura arriva in fondo allo schermo.

Se quei tasti ci sono ancora, l’icona è stata aggiunta dalla pagina pubblica `lume-lemon-eight.vercel.app`, oppure stai guardando il sito dentro Safari. Tieni premuta l’icona, toglila dalla Home, e rifai i passi da `http://lume.local:8787`.

Se l’icona ha un bordo bianco, toglila e aggiungila di nuovo dallo stesso indirizzo. iPhone conserva l’icona finché non la ricrei.

iPhone tiene in memoria la pagina già aperta. Dopo un aggiornamento sul Mac, per vedere la versione nuova chiudi Lume dall’elenco delle app aperte e riaprila dall’icona. Se la pagina è ancora viva e il Mac ha file diversi, può comparire il tasto **Aggiorna Lume**: lo premi e ricarichi senza passare dall’elenco. Se il tasto non c’è, la chiusura dall’elenco è il passaggio che funziona.

### Android

1. Sul Mac, Lume è aperto. Il telefono è sulla stessa Wi-Fi.
2. In **Chrome** apri [lume-lemon-eight.vercel.app](https://lume-lemon-eight.vercel.app).
3. Premi **Installa l’app**. In alternativa: menu di Chrome, poi «Installa app» o «Aggiungi a schermata Home».
4. La prima volta consenti l’accesso alla rete locale.
5. Apri l’icona. Cerca il Mac da sola, come Chrome sul computer.

### Una volta installata

Lo storico si apre dal menu in alto a sinistra, oppure trascinando la chat verso destra. Si chiude trascinandolo a sinistra o toccando la zona scura. In alto a destra, l’icona della penna apre una chat nuova senza passare dallo storico. La lente cerca dentro la chat aperta. Nello storico c’è una ricerca per titolo e messaggi, i quaderni e **Digest di oggi**. Sotto il messaggio, il **+** allega una foto o un documento (PDF o testo): nello stesso messaggio stanno una foto e fino a due documenti. Il microfono detta in italiano. Sul Mac si incolla una foto nel riquadro e si trascina un file sulla chat. In alto, l’icona di condivisione manda l’intera chat. Modalità e modello stanno in una capsula: si tocca e si sceglie dal menu, con il nome corto del modello. Poi **Web** (acceso sulle chat nuove), **Ragiona** e invio. Sull’ultimo messaggio tuo c’è **Modifica**: torna nel riquadro e, quando lo rimandi, la risposta precedente viene sostituita. Sull’ultima risposta ci sono **Copia**, **Condividi**, **Leggi**, **Esporta .md** e **Rifai**, tre continuazioni da toccare, e sotto il testo i link delle fonti. **Rifai** tiene le due risposte di prima, e le frecce ci passano. **Condividi** apre il foglio del telefono (Messaggi, Note, AirDrop); se il browser non lo permette, copia il testo. **Leggi** la pronuncia e, mentre parla, diventa **Stop**. Sul telefono usa la voce italiana del sistema, se è installata. Se l’iPhone è in modalità silenziosa, **Leggi** non si sente: togli la muta o alza il volume. Se il Mac va in stop o Lume si chiude, il telefono mostra **Il Mac non risponde** e **Riprova**. Se il messaggio era già stato inviato e non è partito, resta in attesa e parte da solo appena il Mac risponde. Nello storico, dal menu della chat, **Fissa in cima** ne tiene due sopra le altre: non vengono tolte allo scadere dei giorni. Se selezioni un passaggio della risposta compare **Chiedi su questo**. Se dalla risposta esce un fatto nuovo su di te, Lume chiede se tenerlo nella nota del quaderno di quella chat: **Tieni** lo aggiunge, **No** lo scarta. Sul telefono la copia dello storico si condivide come file; un download semplice spesso non arriva da nessuna parte. Se il modello è in memoria, in fondo allo storico c’è **Scarica il modello**.

Impostazioni e modello sono quelli del Mac. Percorso di Python, indirizzo del modello, tipo di server e chiave si cambiano solo dal Mac. Il telefono può ancora cambiare il resto, quaderni compresi.

## Come si usa

- Il carattere dell’app è Nunito Sans. Si può selezionare e copiare il testo della chat e dei campi; il resto dell’interfaccia no.
- **Invio** manda il messaggio. **Maiusc+Invio** va a capo.
- In alto a destra, la penna apre una chat nuova. Sul Mac c’è anche ⌘N. Lo storico resta nel menu a sinistra, o con il trascinamento da sinistra sul telefono. Nella schermata vuota la candela respira e il fuoco sfarfalla; il segno nello storico resta fermo. Con meno movimento di sistema l’animazione è spenta.
- Il **+**, accanto al messaggio, fa scegliere **Foto** o **Documento**. Si possono tenere insieme una foto e due documenti. La foto si può mandare da sola o insieme a una domanda: il modello la guarda in quel messaggio, e le foto più vecchie restano visibili in chat ma non vengono rimesse nel contesto. Il documento è un PDF o un file di testo: Lume ne legge il testo, fino a 14.000 caratteri e alle prime 40 pagine, e lo manda solo con quel messaggio. Sul Mac, incollare una foto nel riquadro la allega; trascinare un file sulla chat fa lo stesso, fino a quei limiti.
- Il microfono, accanto a **Ragiona**, detta in italiano e scrive nel riquadro. Si ferma toccandolo di nuovo. Se il browser non lo permette, lo dice. Sul telefono usa il riconoscimento del sistema, quando c’è. Nella finestra del Mac il riconoscimento è quello del browser: la voce può uscire dal computer.
- La lente in alto cerca dentro la chat aperta e salta da un passaggio all’altro. Nello storico, **Cerca** guarda i titoli e il testo dei messaggi: se il passaggio è in un messaggio, sotto il titolo compare un pezzo e, aprendola, la chat si ferma lì.
- Si possono tenere fino a tre quaderni (per esempio Personale, Casa, Lavoro), ognuno con la sua nota, una consegna e le fonti del digest. La nota sono i fatti, fino a 20.000 caratteri: **Tieni** scrive lì. La consegna, fino a 2.000 caratteri, dice come rispondere in quel quaderno e non si mescola ai fatti. Le fonti sono un sito o un feed per riga: in modalità Digest il modello le legge prima di cercare il resto. Le chat nuove usano il quaderno selezionato nello storico. Ogni nota è anche un file Markdown in `~/Documents/llm-locale/quaderni`: da Impostazioni, **Apri sul Mac** lo apre. Se lo modifichi e salvi, Lume lo rilegge alla prossima risposta o aprendo le impostazioni. Consegna e fonti restano nell’app, non in quel file. Il nome del file segue il nome del quaderno.
- In Impostazioni, **Scarica una copia** salva chat e quaderni. **Rimetti una copia** li sostituisce. Indirizzo del modello, chiave e percorso di Python restano quelli del Mac.
- Selezionando un passaggio di una risposta compaiono **Traduci** e **Chiedi su questo**. Traduci lo porta in inglese se è italiano, e in italiano se è in un’altra lingua. Chiedi parte una domanda solo su quelle frasi.
- Quando la chat è lunga, o c’è un documento, in alto compare **Compatta**: il modello ne fa un riassunto e da lì in poi usa quello, così il contesto non si riempie. I messaggi restano visibili nella chat.
- Sotto l’ultima risposta compaiono fino a tre continuazioni: le tocchi e partono come messaggio. Arrivano un attimo dopo il testo. **Rifai** ne scrive un’altra e tiene le due di prima: le frecce sotto il testo passano dall’una all’altra. Quella in chat, l’ultima, è quella che il modello ricorda.
- In alto, l’icona accanto alla lente condivide l’intera chat. Sul telefono apre il foglio di sistema; se non può, copia il testo.
- Se la risposta contiene un fatto stabile su di te che non è già nella nota del quaderno, compare **Tenere in nota?**. **Tieni** lo aggiunge a quel quaderno, **No** lo scarta. Non viene scritto da solo.
- Il pallino in basso a sinistra dice se Ollama è attivo e se il modello è già in memoria. Se non è caricato, la prima risposta può richiedere un minuto. **Scarica il modello** lo toglie dalla memoria quando hai finito. Con un server OpenAI il pallino dice solo se il server risponde: da qui il modello non si scarica.
- Una chat nuova ha **Web** acceso. Si spegne dal tasto sotto il messaggio. Il modello cerca per fatti e notizie, e non cerca per una riscrittura o una spiegazione.
- **Digest di oggi**, nello storico o nella schermata vuota, prepara una chat Digest con la richiesta già nel riquadro.
- Impostazioni (anche ⌘,): server del modello (Ollama oppure formato OpenAI), URL, chiave se serve, modello predefinito, contesto, temperatura, percorso di Python, numero massimo di risultati, ragionamento, giorni di storico, quaderni, copia dello storico, e la rete. **Solo questo Mac** e **Codice per gli altri dispositivi** sono spente: la rete di casa resta aperta. In ogni quaderno ci sono la nota, la consegna e le fonti del digest. La nota, fino a 20.000 caratteri, viene aggiunta alle chat di quel quaderno: più è lunga, meno spazio resta al dialogo. La consegna vale nello stesso modo, ed è corta. Sul telefono il foglio sale dal basso e si chiude trascinandolo giù. Indirizzo, chiave e Python, da telefono, non si modificano. **Digest di oggi**, se il quaderno ha delle fonti, lo dice già nella richiesta.
- All’avvio restano le chat toccate negli ultimi 30 giorni (il numero è nelle impostazioni; 0 le tiene tutte). Le chat vuote si tolgono, tranne quella aperta. Una chat fissata resta comunque. Una pagina letta con **Web** non viene rimandata per intero al modello nei messaggi successivi: in chat restano la risposta e le fonti.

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

La ricerca web usa il Python del kit in `~/Documents/llm-locale` (virtualenv `.venv` e pacchetto `ddgs`), non un servizio a pagamento. Con Ollama l’API è quella nativa, `POST /api/chat`, così passano contesto e ragionamento. Con un server in formato OpenAI l’API è `POST /v1/chat/completions`. La lettura di una pagina accetta solo indirizzi pubblici: un router o un altro computer di casa non si scaricano.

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

**Il browser non si collega.** Lume deve essere l’app installata, o la finestra di sviluppo, non tutte e due. Chrome va ricaricato se hai appena concesso la rete locale. Safari e iPhone vanno su `http://lume.local:8787`. L’app del telefono funziona solo mentre il Mac è acceso e sulla stessa rete. Se `lume.local` non si apre, controlla che Lume sia in esecuzione, che il telefono sia sulla stessa Wi-Fi, e che in Impostazioni non sia acceso **Solo questo Mac**. Se è acceso **Codice per gli altri dispositivi**, apri il link copiato dal Mac, non solo `lume.local`.

**Sul telefono si vedono i tasti di Safari, o l’icona ha il bordo bianco.** L’icona è stata aggiunta dall’indirizzo sbagliato, o è rimasta quella vecchia. Toglila dalla Home e aggiungila di nuovo da `http://lume.local:8787`, con i passi della sezione iPhone. Poi aprila dall’icona, non dalla scheda di Safari.

**Sul telefono non compare l’ultimo aggiornamento.** Chiudi Lume dall’elenco delle app aperte e riaprila dall’icona. iPhone non ricarica la pagina finché quel processo è ancora in memoria.

**L’app non si apre dopo il .dmg.** Tasto destro › Apri, ed eventualmente `xattr`.

**La finestra di sviluppo non si apre.** `npm run dev` va lanciato da un Terminale con accesso allo schermo. Se la porta è occupata, chiudi l’altra copia di Lume.

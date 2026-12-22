# Installare Fioca

Quattro cose: **Fioca**, **Ollama**, un **modello** e, per la ricerca web, **Python**. Servono circa 20 minuti, quasi tutti di download. Installata Fioca, al resto ti accompagna lei.

- [L'avviso «app non firmata»](#lavviso-app-non-firmata)
- [Mac](#mac)
- [Windows](#windows)
- [Prepariamo Fioca](#prepariamo-fioca)
- [A mano](#a-mano): [Ollama e il modello](#ollama-e-il-modello), [Ricerca web](#ricerca-web)
- [Controllare che funzioni](#controllare-che-funzioni)
- [Aggiornare e togliere](#aggiornare-e-togliere)

## L'avviso «app non firmata»

La prima volta il Mac o il PC ti fermano, perché Fioca non ha la firma a pagamento di Apple e di Microsoft. L'avviso dice che il computer non sa chi l'ha fatta, non che ha trovato un virus. Scaricala solo dalla [pagina delle versioni](https://github.com/brunelloalessio-dev/local-llm-ui/releases/latest) di questo progetto, dove c'è anche tutto il codice.

## Mac

Serve un Mac con Apple Silicon (M1 o successivo) e macOS 14 o più recente. Per sapere cos'hai: menu  › **Informazioni su questo Mac**.

1. Scarica il file `.dmg` dalla [pagina delle versioni](https://github.com/brunelloalessio-dev/local-llm-ui/releases/latest).
2. Aprilo e trascina **Fioca** nella cartella **Applicazioni**. *Cosa devi vedere:* l'icona di Fioca dentro Applicazioni.
3. Apri Fioca. Un avviso dice che Apple non può verificarla: premi **Fine**. **Non** premere «Sposta nel Cestino». *Cosa devi vedere:* l'avviso con i tasti **Fine** e «Sposta nel Cestino».

   <!-- ![L'avviso del Mac: si preme Fine](immagini/installazione/mac-1-avviso.png) -->

4. Apri **Impostazioni di Sistema › Privacy e sicurezza** e scorri in basso, fino a **Sicurezza**. Alla riga che parla di Fioca premi **Apri comunque**. Il tasto resta per circa un'ora: se non c'è, riprova ad aprire Fioca e torna qui. *Cosa devi vedere:* la riga che parla di Fioca, con **Apri comunque**.

   <!-- ![Privacy e sicurezza: il tasto Apri comunque](immagini/installazione/mac-2-privacy.png) -->

5. Conferma con **Apri comunque** e, se te lo chiede, con la password del Mac o Touch ID. *Cosa devi vedere:* Fioca che si apre e la prima domanda, **Chi può entrare?**.

   <!-- ![La conferma: Apri comunque](immagini/installazione/mac-3-conferma.png) -->

Da lì in poi si apre come le altre app, anche dopo gli aggiornamenti fatti da Fioca.

Se **Apri comunque** non compare proprio, o macOS dice che l'app è danneggiata, controlla di averla scaricata dalla pagina qui sopra. Poi apri il **Terminale**, incolla questa riga, premi Invio e riapri Fioca. Toglie solo a Fioca il segno «scaricata da internet»:

```bash
xattr -dr com.apple.quarantine "/Applications/Fioca.app"
```

La prima volta macOS può chiedere se Fioca può **accettare connessioni in entrata** o trovare dispositivi sulla rete: serve solo per usarla dal telefono.

## Windows

Serve Windows 10 (22H2) o 11 a 64 bit. I nomi dei tasti possono cambiare un poco da una versione all'altra.

1. Scarica il file `Fioca-…-setup.exe` dalla [pagina delle versioni](https://github.com/brunelloalessio-dev/local-llm-ui/releases/latest). Se il browser lo trattiene perché «non viene scaricato di frequente»: in Edge premi i tre puntini accanto al file, poi **Mantieni**, **Mostra altro** e **Mantieni comunque**.

   <!-- ![Edge trattiene il file: si sceglie di tenerlo](immagini/installazione/windows-1-download.png) -->

2. Aprilo. *Cosa devi vedere:* **Windows ha protetto il PC**, se il PC lo chiede. In quel caso, premi **Ulteriori informazioni**.

   <!-- ![Windows ha protetto il PC: Ulteriori informazioni](immagini/installazione/windows-2-protetto.png) -->

3. Premi **Esegui comunque**.

   <!-- ![Il tasto Esegui comunque](immagini/installazione/windows-3-esegui.png) -->

4. Fioca si installa da sola, solo per il tuo utente, e si apre. La trovi poi nel menu Start. *Cosa devi vedere:* la finestra di Fioca con la prima domanda, **Chi può entrare?**.
5. Se Windows chiede di consentire l'accesso alla rete, scegli le **reti private**. Serve solo per usarla dal telefono.

Su alcuni PC con Windows 11 a fermarla è il **Controllo intelligente delle app**, che non ha un tasto per andare avanti e non fa eccezioni. Per installare Fioca andrebbe spento del tutto, in **Sicurezza di Windows › Controllo delle app e del browser**: così il PC è meno protetto anche dagli altri programmi. Decidi tu; se hai dubbi, lascialo acceso.

**Chiudere la finestra non spegne Fioca:** resta nell'area di notifica, vicino all'orologio, così il telefono continua a funzionare. Per spegnerla: tasto destro sull'icona › **Esci**.

Il menu in alto è nascosto: compare premendo **Alt**.

## Prepariamo Fioca

La prima volta Fioca fa due domande, chi può entrare e quanto restano le chat, con una risposta già segnata. Poi si apre una lista. Ogni riga dice se è a posto e, se non lo è, ha il tasto per sistemarla.

1. **Ollama.** **Scarica Ollama** apre il sito: installalo e aprilo (se è già installato ma chiuso, il tasto è **Apri Ollama** e lo apre lui). La riga si aggiorna da sola e dice «Ollama è acceso».
2. **Modello.** Fioca guarda quanta memoria ha il computer e ne consiglia uno. **Scarica** lo scarica, con la barra di avanzamento: sono diversi GB. A fine scarico la riga dice «Modello pronto». Se sul disco non c'è abbastanza spazio si ferma e dice quanto liberare. Se ne hai già altri, puoi usare quelli.
3. **Prova di risposta.** **Prova** manda una domanda e dice in quanti secondi risponde. La prima volta il modello si deve caricare. A prova riuscita compare «Prova riuscita».
4. **Ricerca web** (facoltativa). Se manca Python, **Scarica Python** apre [python.org](https://www.python.org/downloads/): installalo e premi **Ricontrolla**; poi **Prepara** scarica il resto in una cartella a parte. A fine lavoro la riga dice «Ricerca web pronta».
5. **Telefono** (facoltativo). **Collega** mostra chi può entrare, i passi per iPhone e Android e il tasto **Mostra il QR**, per non scrivere l'indirizzo. Quando un telefono si collega, la riga dice «Un dispositivo si è collegato».

Mentre il modello si scarica, **Guarda un esempio** apre una chat finta: quattro domande con risposte già pronte, un grafico, una tabella da aprire come foglio, una formula e un QR, tutte da toccare. Non usa il modello e non si salva niente; **Chiudi** riporta alla lista. Lo stesso tasto sta nella chat nuova, anche sul telefono, finché nessun modello può rispondere.

**Comincia a scrivere** chiude la lista, e puoi chiuderla anche prima. Si riapre da **Impostazioni › Controlla che sia tutto a posto**. Scaricare e installare si può solo dal computer, non dal telefono.

## A mano

Serve solo se preferisci i comandi, o se un passaggio della lista non riesce.

### Ollama e il modello

Ollama è il programma che fa girare il modello.

1. Scaricalo da [ollama.com/download](https://ollama.com/download) e installalo.
2. Aprilo. Resta acceso in sottofondo (sul Mac nella barra in alto, su Windows vicino all'orologio).
3. Scegli il modello in base alla memoria del computer: [quale modello](modelli.md).
4. Apri il **Terminale** (Mac) o **PowerShell** (Windows) e scaricalo. Per esempio, con 16 GB:

   ```bash
   ollama pull gemma4:12b-it-qat
   ```

5. In Fioca sceglilo nel selettore sotto il riquadro (diventa anche quello delle chat nuove), oppure scrivilo in **Impostazioni › Modello delle chat nuove**. In **Memoria della chat** metti il numero indicato in [quale modello](modelli.md).

Il pallino in basso a sinistra dice se Ollama risponde.

### Ricerca web

Si può saltare: senza, Fioca risponde con quello che il modello sa già.

Serve **Python 3.10 o più recente**, da [python.org/downloads](https://www.python.org/downloads/). Poi due comandi, una volta sola.

**Sul Mac**, nel Terminale:

```bash
python3 -m venv ~/Documents/llm-locale/.venv
```

```bash
~/Documents/llm-locale/.venv/bin/python -m pip install "ddgs>=9.16.0"
```

Se il secondo comando dice che la versione di Python è troppo vecchia, hai ancora quella di macOS: installa Python da python.org, chiudi il Terminale, cancella la cartella `.venv` appena creata in `Documenti/llm-locale` e ripeti.

**Su Windows**, in PowerShell:

```powershell
py -m venv "$env:LOCALAPPDATA\Lume\python"
```

```powershell
& "$env:LOCALAPPDATA\Lume\python\Scripts\python.exe" -m pip install "ddgs>=9.16.0"
```

In tutti e due i casi Fioca cerca Python proprio lì: non c'è niente da scrivere nelle Impostazioni. Se l'hai messo altrove, indicalo in **Impostazioni › Python per la ricerca web**.

## Controllare che funzioni

1. Il pallino in basso a sinistra è verde o giallo: Ollama risponde. Giallo vuol dire che il modello non è ancora in memoria.
2. Scrivi «Ciao, chi sei?» con **Web** spento. La prima risposta può richiedere un minuto, mentre il modello si carica.
3. Accendi **Web** e chiedi «Che notizie ci sono oggi?». Mentre lavora si vede cosa cerca e quali siti legge; sotto la risposta ci sono le fonti.
4. Dal telefono: segui [Dagli altri dispositivi](guida.md#dagli-altri-dispositivi).

Se un passaggio non riesce: [Problemi comuni](guida.md#problemi-comuni).

## Aggiornare e togliere

**Aggiornare.** All'apertura Fioca cerca una versione nuova e chiede prima di installarla. Si può cercare a mano da **Fioca › Cerca aggiornamenti…**. Le chat restano.

**Togliere.** Sul Mac butta Fioca nel Cestino; su Windows **Impostazioni › App › App installate › Fioca › Disinstalla**. Le chat restano su disco finché non cancelli anche la loro cartella:

| | Chat e impostazioni | Cose da ricordare |
| --- | --- | --- |
| Mac | `~/Library/Application Support/Lume` | `~/Documents/llm-locale/quaderni` |
| Windows | `%APPDATA%\Lume` | `Documenti\llm-locale\quaderni` |

Il modello si toglie a parte con `ollama rm` seguito dal suo nome.

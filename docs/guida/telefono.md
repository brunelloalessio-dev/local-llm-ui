# Dal telefono e da altri computer

[Guida](../guida.md) › Dal telefono e da altri computer. [In English](../en/guide/phone.md)

**In questa pagina:** [Collegare il telefono](#collegare-il-telefono) · [Chi può entrare](#chi-può-entrare) · [Comandi Rapidi dell’iPhone](#comandi-rapidi-delliphone) · [Da un altro computer](#da-un-altro-computer) · [Da fuori casa](#da-fuori-casa)

## Collegare il telefono

Fioca deve essere aperta sul computer, e il dispositivo sulla stessa Wi-Fi. La prima volta il sistema può chiedere di lasciar entrare le connessioni: accetta (su Windows, per le reti private).

**iPhone.** L'icona va creata da `lume.local`, non dalla pagina pubblica.

1. In **Safari** apri `http://lume.local:8787` e aspetta di vedere la chat.
2. **Condividi** › **Aggiungi a Home**, poi conferma.
3. Apri Fioca dall'icona.

Aperta dall'icona restano solo l'ora e la batteria. Se vedi ancora i tasti di Safari, l'icona ha un bordo bianco o doppio, o il titolo in alto è sfumato, toglila e rifai i passi.

### Android

In **Chrome** apri [lume-lemon-eight.vercel.app](https://lume-lemon-eight.vercel.app), premi **Installa l'app** (o dal menu «Aggiungi a schermata Home») e consenti la rete locale.

### Con il QR, senza scrivere l'indirizzo

Sul computer premi **Mostra il QR** e inquadralo con la fotocamera del telefono. Il tasto è in **Prime prove › Metti Fioca sul telefono**, alla riga **Telefono** di **Prepariamo Fioca** e in **Impostazioni › Telefono**. Con il codice acceso il QR contiene il codice: chi lo inquadra entra.

### Sul telefono

Lo storico si apre dal menu in alto a sinistra o trascinando verso destra. **Condividi** apre il foglio di sistema, o copia il testo. Con l'iPhone in silenzioso **Leggi** e **Ascolta** non si sentono. Se il computer è in stop o Fioca è chiusa compare una candela spenta con **Fioca non si raggiunge**; si ricollega da sola, e un messaggio non partito resta in attesa e parte appena può.

Compare anche aprendo l’icona a computer spento, se il telefono si è collegato negli ultimi 30 giorni. La chat segue il dito e si allontana mostrando il menu: basta un colpetto veloce, e un tocco sulla chat la riporta. Nel riquadro del messaggio un tasto solo apre modo, modello, Web, ragionamento e piano; «Leggi» e «Riscrivi» stanno in **Altro**.

Dal telefono si cambiano quasi tutte le impostazioni. Solo dal computer: Python, indirizzo del modello, tipo di server, chiave, giorni delle chat, apertura all'accensione e **Rimetti una copia**.

### Fotografare una carta

Il tasto con la macchina fotografica, accanto al **+**, apre la fotocamera: Fioca dice [che carta è](documenti.md#fotografa-una-carta). Serve un modello che resta sul computer, e per **Ricordamelo** il codice d'accesso.

## Chi può entrare

Di partenza chiunque sia sulla tua Wi-Fi può aprire Fioca, e quindi leggere le chat. In Impostazioni:

- **Solo questo computer**: gli altri dispositivi non la trovano più.
- **Codice per gli altri dispositivi**: serve il link copiato dal computer, o il suo QR.

Dopo aver cambiato queste due voci premi **Salva** e riapri le Impostazioni: lì trovi il link e il QR giusti.

## Comandi Rapidi dell’iPhone

### Chiedi a Fioca, da un iPhone

Un comando manda il testo che hai selezionato e mostra la risposta. Fioca è aperta sul computer, l’iPhone è sulla stessa Wi-Fi, e **Solo questo computer** è spento. La chat resta nell’elenco, senza prendere il posto di quella che stavi guardando. Il testo può arrivare a 20.000 caratteri.

1. In **Comandi Rapidi** crea un comando e chiamalo **Chiedi a Fioca**.
2. Aggiungi **Ottieni contenuto dell’URL**.
3. Indirizzo `http://lume.local:8787/api/chiedi`, metodo **POST**.
4. Corpo **JSON**: un campo `text` con **Input delle scorciatoie**.
5. Intestazione `Content-Type` con valore `application/json`.
6. Aggiungi **Ottieni valore del dizionario**, chiave `answer`, poi **Mostra risultato**.
7. Nei dettagli del comando attiva **Mostra nel foglio di condivisione** e accetta il testo. Da una pagina: seleziona, **Condividi**, **Chiedi a Fioca**.

Se `answer` è vuoto, la chiave `errore` dice perché. Se il comando smette di aspettare, apri Fioca: la chat c’è lo stesso.

Con il **codice** acceso: in Impostazioni › Telefono copia il link. Nel comando aggiungi l’intestazione `Authorization` con valore `Bearer ` seguito dal pezzo del link dopo `accesso=`.

### Manda a Fioca, dal foglio di condivisione

Un comando manda un file al computer e mostra la risposta. Fioca è aperta sul computer, l’iPhone è sulla stessa Wi-Fi, e **Solo questo computer** è spento. Non è ancora provato su un iPhone vero.

- **Un vocale di WhatsApp** torna scritto. Il modello non si usa, e le parole restano in una chat «Vocale», con giorno e ora.
- **A una foto** Fioca chiede «Guarda questa foto: che cos’è?»: una lettera, una bolletta o uno scontrino hanno la loro scheda, che ti aspetta in Fioca.
- **Un PDF, Word, Excel, epub o testo** viene riassunto.

Se servono più di 50 secondi il telefono lo dice, e la risposta la trovi in Fioca.

1. In **Comandi Rapidi** crea un comando e chiamalo **Manda a Fioca**. Nei dettagli attiva **Mostra nel foglio di condivisione** e accetta immagini, file, PDF, audio (file multimediali) e testo.
2. Aggiungi **Ottieni contenuto dell’URL**, indirizzo `http://lume.local:8787/api/send`, metodo **POST**.
3. Corpo della richiesta: **File**, e come file **Input delle scorciatoie**.
4. Aggiungi **Ottieni valore del dizionario**, chiave `answer`, poi **Mostra risultato**.
5. In WhatsApp tieni premuto il vocale, **Inoltra** › **Condividi**, poi **Manda a Fioca**.

Se `answer` è vuoto, la chiave `errore` dice perché. Con il **codice** acceso, aggiungi la stessa intestazione `Authorization` di **Chiedi a Fioca**.

I limiti:

- Un file alla volta, fino a 20 MB (i vocali fino a 16 MB). I video no.
- Foto e documenti solo con un modello che resta sul computer.
- I vocali li legge il computer. Su Windows, anche quelli di WhatsApp, dopo aver premuto **Scarica** in [Vocali e riunioni in testo](voce.md#vocali-e-registrazioni).
- Su Windows le foto dell’iPhone (HEIC) vanno prima convertite: nel comando, prima di mandarle, aggiungi **Converti immagine** in JPEG.

### Quattro comandi pronti

Hanno tutti la stessa forma di **Chiedi a Fioca** (passi 2–6): cambia solo il testo che mandi. Al posto di **Input delle scorciatoie** metti il testo qui sotto, scritto a mano nel campo `text`; per il primo aggiungi prima **Detta testo** e usa il suo risultato.

| Nome del comando | Testo del campo `text` | Dove si usa |
| --- | --- | --- |
| **Chiedi a Fioca a voce** | il risultato di **Detta testo** | Siri («Ehi Siri, chiedi a Fioca a voce»), tasto Azione, Apple Watch |
| **Cosa ho oggi?** | `Cosa ho oggi in agenda?` | Siri, Home, Watch |
| **Riassumi gli appunti** | `Riassumi in cinque righe gli appunti che ti do.` + **Appunti** (la clipboard) | Foglio di condivisione, Mac |
| **Digest al volo** | `Fammi un digest delle notizie di oggi sui miei argomenti.` | Siri, Home |

### Una pagina per la schermata Home

Se vuoi solo chiedere, riassumere o tradurre un testo, apri in Safari `http://lume.local:8787/rapido` e scegli **Condividi** › **Aggiungi a Home**. L'icona si apre su un campo con tre tasti: **Chiedi** manda il testo com'è, **Riassumi** lo riassume, **Traduci** lo porta in italiano (in inglese, se è già italiano). La risposta compare sulla pagina e **Apri la chat** la porta in Fioca. Serve Fioca aperta sul computer e **Solo questo computer** spento. Non è ancora provata su un iPhone vero.

## Da un altro computer

### Computer

In Chrome apri [lume-lemon-eight.vercel.app](https://lume-lemon-eight.vercel.app) e consenti l'accesso alla rete locale: cerca il computer da sola. Safari non chiede quel permesso: vai su [http://lume.local:8787](http://lume.local:8787).

**Un computer che ne usa un altro.** Se una Fioca resta accesa in casa (il «server»), un altro computer può usarla in una finestra a parte, con le chat che restano là.

1. Sul server: **Impostazioni › Telefono › Computer associati › Aggiungi un computer**. Compaiono indirizzo, codice di 6 cifre (vale 2 minuti, una volta) e un segno.
2. Sull'altro: **Impostazioni › Telefono › Usa la Fioca di un altro computer**. Scrivi indirizzo e codice, poi **Associa**. Il segno deve essere uguale sui due schermi: se non lo è, premi **Dimentica**.
3. **Apri** mostra le chat del server.

La connessione è cifrata. Da lì all'inizio non si cambia niente del server: in **Cosa possono cambiare da lì** accendi, se vuoi, **Modello e server** (indirizzi e chiave API, che si può scrivere e mai leggere) e **Servizi** (Telegram, attesa del caricatore, apertura all'accensione). Eseguire programmi, modificare file, giorni delle chat, copie e cifratura restano sempre al server. **Togli** chiude fuori quel computer subito.

### Più computer con Fioca a casa

Se hai Fioca su due computer, il secondo si annuncia come `lume-nome.local`. In **Impostazioni › Telefono**, «Altri computer con Fioca», segni nome e indirizzo (solo nomi `.local` o indirizzi di casa, fino a 5): sul telefono compare un link «Apri …» per ognuno. Ogni computer tiene le sue chat, le sue impostazioni e il suo codice d'accesso.

## Da fuori casa

Da fuori Fioca non si collega, ed è voluto: non aprire la porta 8787 sul router, Fioca non è fatta per stare su internet. Fuori casa le puoi scrivere da [Telegram](calendario.md#telegram).

Chi conosce già [Tailscale](https://tailscale.com) (una rete privata tra i propri dispositivi) può aprire `http://NOME-DEL-COMPUTER:8787` dal telefono, con lo stesso account e il computer acceso. Fioca non lo installa e non lo gestisce.

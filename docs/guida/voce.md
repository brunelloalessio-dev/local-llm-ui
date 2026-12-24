# Voce, vocali e riunioni

[Guida](../guida.md) › Voce, vocali e riunioni. [In English](../en/guide/voice.md)

**In questa pagina:** [Dettare](#dettare) · [Farsi leggere le risposte](#farsi-leggere-le-risposte) · [Ascoltare un documento](#ascoltare-un-documento) · [Parla con Fioca](#parla-con-fioca) · [Vocali e registrazioni](#vocali-e-registrazioni) · [Riunioni](#riunioni) · [Diario](#diario) · [Traduttore a due](#traduttore-a-due)

## Dettare

- Il microfono, accanto a **Ragiona**, detta nella lingua della casella (italiano o inglese). **Sul Mac con macOS 26 o più nuovo**, nella finestra di Fioca usa il riconoscimento vocale di Apple, tutto sul computer; al primo uso macOS chiede il permesso del microfono, e serve il modello vocale della lingua (si scarica da Impostazioni di Sistema › Tastiera › Dettatura: Fioca non lo scarica da sola).

  Dove non c'è, si prova il riconoscimento del browser, e la voce può uscire dal computer. Nella finestra su Windows, o senza Apple, si usa la dettatura del sistema: tasto Windows + H, oppure Impostazioni di Sistema › Tastiera › Dettatura sul Mac. **Dal telefono** il tasto risponde «non ancora abilitato»: serve un indirizzo https; per ora usa il microfono della tastiera.
- Dopo una dettatura compare **Sistema** sotto il campo: il modello di tutti i giorni toglie le esitazioni e mette la punteggiatura, e vedi il testo prima e dopo. Il campo cambia solo con «Usa il testo sistemato».

## Farsi leggere le risposte

- **Leggi** (diventa **Stop**) solo sull'ultima. Con la voce del sistema; sul computer, se in Impostazioni › Generali hai scaricato **Voce naturale per «Leggi»** (Piper, circa 300 MB, una volta sola), con una voce più naturale, sempre senza internet. **Togli** la cancella.

## Ascoltare un documento

In cima a un documento aperto (PDF, Word, libro o testo, anche un documento di un progetto nella finestra del computer) c'è **Ascolta**. In basso compare una barra con **Frase prima**, **Pausa**, **Frase dopo**, la velocità (da 0,8× a 2×), la pagina e quanto manca. La frase letta è illuminata e la pagina gira da sola. Con delle parole selezionate c'è **Ascolta da qui**. Se chiudi e riapri, **Riprendi l’ascolto** riparte dalla stessa frase, su quel dispositivo.

Funziona su Mac, Windows e telefono. Sul computer, se hai scaricato Piper (vedi sopra, in Impostazioni › Generali), la voce è quella naturale; altrimenti, e sul telefono, è la voce del dispositivo.

Limiti: non vale per i fogli di calcolo; riunioni e vocali hanno la loro registrazione. Di un documento molto lungo si ascolta solo la parte che Fioca ha letto.

## Parla con Fioca

Il tasto con le onde accanto al microfono, **Voce e riunioni** (solo dal computer), ha **Parla con Fioca** (dove la dettatura funziona): apre uno schermo con una candela che segue la voce. Parli, e quando stai zitto per un paio di secondi Fioca manda quello che hai detto, aspetta la risposta, la legge ad alta voce e torna ad ascoltarti, senza toccare niente. **Ferma** (o Esc) chiude tutto.

**In sottofondo** mette Fioca da parte e lascia una pallina con la stessa candela sopra le altre finestre: la trascini dove vuoi, il tasto con la finestra riporta Fioca, il quadrato ferma. La pallina non va col telefono. Il movimento della candela segue il microfono mentre parli; mentre Fioca risponde segue il ritmo delle parole, non il suono vero. Con «Meno movimento» la candela resta ferma e respira piano. Per una voce più naturale c'è Piper (vedi **Leggi**).

## Vocali e registrazioni

**Su Windows**, nella finestra del computer, apri **Impostazioni › Generali › Vocali e riunioni in testo** e premi **Scarica**: arrivano whisper.cpp e il suo modello (200 MB, una volta sola). Poi vocali (anche `.opus` di WhatsApp), memo e riunioni registrate diventano testo su quel computer, senza internet, anche per [Manda a Fioca](telefono.md#manda-a-fioca-dal-foglio-di-condivisione) e il bot Telegram. **Togli** li cancella. È più lento che sul Mac: per una riunione lunga ci vuole un po'. Non è ancora provato a mano su un PC Windows, solo sui computer di GitHub. Chi aveva già messo a mano `whisper-cli.exe` e un modello `ggml-….bin` nella cartella `whisper` dei dati di Fioca li tiene.

### Vocali di WhatsApp

(`.opus`, `.ogg`): si trascinano sulla chat o si allegano, uno o più insieme, anche dal telefono (dal telefono fino a 16 MB l'uno, che per WhatsApp sono ore). Le parole le scrive il computer che fa da server, senza internet e il suono non si tiene, se non lo chiedi (vedi sotto). Più vocali diventano un allegato solo, in ordine di data, ognuno col giorno, l'ora e il nome; quando il nome dice solo il giorno (Android), l'ora non c'è. Tocca l'allegato per leggere e copiare il testo, o premi **Riassumi**. Sul Mac serve il riconoscimento vocale di macOS 26, su Windows il download qui sopra.

**Riascoltare una frase.** Con **Impostazioni › Dati › Riascolta i vocali** acceso (è spento di partenza), il suono dei vocali che alleghi dalla finestra del computer, o mandi dal telefono (non con [Manda a Fioca](telefono.md#manda-a-fioca-dal-foglio-di-condivisione) né al bot Telegram), resta sul computer 30 giorni, cifrato insieme alle chat e fuori dalle copie: apri il testo dell'allegato e clicca una frase. Se cancelli la chat per sempre se ne va con lei. È la voce di un'altra persona: accendilo se ti serve davvero. Vale per i vocali allegati da quel momento, e sul Mac: su Windows il testo non ha i tempi. Si riascolta solo dalla finestra del computer, non dal telefono. Il suono di un vocale dal telefono non resta se il computer si riavvia tra la lettura e l'invio, se il browser del telefono non sa aprire il file o se il vocale è troppo lungo (più di circa otto minuti). In una chat temporanea la copia del suono va via con la pulizia del giorno dopo.

### Rispondere a un vocale

Sotto il vocale allegato premi **Rispondi** (o scrivi «rispondi che va bene giovedì»). Fioca scrive un messaggio corto in prima persona, da copiare; **Più corto** e **Più formale** lo rifanno. Dal telefono **Condividi** o **Apri WhatsApp** lo portano nell'app, dove scegli tu a chi mandarlo. Fioca non manda niente.

### Memo vocali

Un **memo vocale** (`.m4a`, `.mp3`, `.wav`…) si allega come un documento: sul Mac, con macOS 26 e il riconoscimento vocale italiano installato (Impostazioni di Sistema › Tastiera › Dettatura), Fioca ne scrive le parole sul computer, senza internet, e propone «Riassumi questa registrazione…» nel messaggio. Su Windows serve il download qui sopra. Un'automazione che tiene d'occhio una cartella trascrive anche i memo nuovi.

## Riunioni

### Registrare una riunione

Il tasto con le onde, accanto al microfono (solo nella finestra), registra fino a 90 minuti; macOS chiede il permesso la prima volta. Il tasto apre un menu: **Solo microfono**, oppure **Microfono e audio del computer** per una riunione online, dove le voci degli altri escono dalle casse (Mac con macOS 13 o più nuovo, e Windows). Sul Mac l'audio del computer vuole il permesso di registrare schermo e audio: Fioca tiene solo il suono e non guarda lo schermo.

Se l'audio del computer non arriva, la registrazione va avanti con il microfono e Fioca lo dice. Il menu ricorda l'ultima scelta. **Ferma e trascrivi** allega la registrazione, trascritta sul computer come un memo vocale, con la richiesta di riassunto già scritta. Il suono non lascia il computer. Nel menu del tasto, **Riunioni** elenca quelle già fatte, anche dopo aver cambiato chat: data, testo e riascolto. Il file è quello del messaggio, non una copia.

Con la cifratura accesa anche la registrazione è cifrata. Fioca la cancella quando la sua chat sparisce del tutto (anche dal cestino), o dopo un giorno se non è mai stata mandata. Dopo «Rimetti una copia» le registrazioni che c’erano restano sul disco.

- **Riascoltare un punto della riunione:** nella chat apri la trascrizione e clicca una frase: la registrazione parte da lì, e un altro clic la ferma. Vale nella finestra del Mac, per le riunioni registrate dalla 3.0 in poi. Su Windows la trascrizione non ha i tempi: si riascolta tutta da **Riunioni**. Per i vocali serve l'interruttore descritto sopra.

### Decisioni e compiti

Dopo una registrazione, o allegando un verbale (tasto **Decisioni e compiti**), sotto il riassunto c'è una scheda con le decisioni e i compiti, con chi li fa ed entro quando. Spunta quelli che vuoi e premi **Metti in lista** o **Ricordamelo** (solo quelli con un giorno, con **Proponi eventi e promemoria** acceso; dal telefono serve il codice d'accesso). Con un server Windows la scheda dice che si è aperto un file per il calendario, e il telefono lo dice prima del clic. Un compito le cui parole non sono nel testo viene scartato. Controlla comunque: qualcosa può mancare.

## Diario

In **Altro**, nella barra, **Diario** è un foglio per due minuti la sera. **Racconta, due minuti**: parli, poi **Ho finito**, e la voce diventa testo; il suono non si tiene. Oppure **Scrivi**. Con **Tieni** la pagina resta, con **Butta** no. Sotto ci sono le pagine di prima: si cercano, si correggono e si eliminano.

- **Il mese:** sopra le pagine, una candelina segna i giorni scritti; un clic apre quella pagina.
- **Metti in ordine:** dopo il racconto a voce, il modello su questo computer toglie esitazioni e ripetizioni e mette la punteggiatura. Vedi prima e dopo, e scegli tu.
- **Chiedi al diario:** apre una chat nel progetto «Diario» («quando ho visto Marta?»). Quella chat, come le altre, si vede anche dal telefono.

Le pagine stanno nel progetto «Diario»: apri lì una chat per fare domande su quello che hai raccontato. Le legge solo un modello che resta sul computer. Non entrano nella copia settimanale; le porta fuori **Impostazioni › Dati › Esporta i miei dati**.

L’automazione pronta [**Il diario della sera**](calendario.md#quelle-già-pronte) manda un avviso solo se quel giorno non hai ancora scritto niente.

Limiti: solo nella finestra del computer, non dal telefono. A voce solo sul Mac; su Windows si scrive.

- **Un mese fa, un anno fa:** se c’è una pagina dello stesso giorno di un mese o di un anno prima, la vedi sopra le altre.

## Traduttore a due

Dal menu **⋯** in alto (o da ⌘K) **Traduttore a due** apre lo schermo diviso in due metà, una per persona. Scegli la lingua di ognuno; chi parla scrive nella sua metà e l'altro legge la traduzione in grande nella propria. Sul telefono, appoggiato sul tavolo, la metà di fronte è capovolta per chi ti sta davanti; sul computer parte diritta, e la freccia al centro la gira. Le lingue sono italiano, inglese, francese, spagnolo, tedesco, portoghese, romeno, albanese, ucraino, arabo e cinese: quanto traduce bene dipende dal modello. Funziona solo con un modello che resta sul computer, e chiudendo non resta niente.

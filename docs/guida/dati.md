# Cosa resta tuo: dati, copie e sicurezza

[Guida](../guida.md) › Cosa resta tuo: dati, copie e sicurezza. [In English](../en/guide/your-data.md)

**In questa pagina:** [Cosa resta sul computer](#cosa-resta-sul-computer) · [Web e letture dal computer](dati.md#web-e-letture-dal-computer) · [Blocco e cifratura](#blocco-e-cifratura) · [Copie e ripristino](#copie-e-ripristino) · [Numeri, errori e spazio](#numeri-errori-e-spazio)

## Cosa resta sul computer

- **Cosa resta sul computer?**, nel menu **⋯** in alto nella chat, dice per quella chat (con un punto ambra sul **⋯** quando il modello è online) dove va il modello, se la ricerca web è accesa, se passa da Telegram e (nella finestra) se il Calendario è attivo.

### Dati personali e modelli online

Con un modello che non resta sul computer (Ollama Cloud, un server fuori casa), IBAN, codici fiscali, email e numeri di telefono partono come segnaposto (`[IBAN_1]`, `[EMAIL_1]`…): il modello online non li vede e nella risposta tornano i valori veri. Le foto non si possono nascondere. Con un modello che resta qui non cambia niente.

## Web e letture dal computer

Con **Web** acceso, quando il modello sta per usare un programma esterno o leggere il Calendario o i promemoria, la risposta si ferma:

- **Stacca il Web e usa** spegne **Web** per quella chat e va avanti: niente di quello che legge esce in una ricerca. Resta spento finché non lo riaccendi.
- **Usa col Web** va avanti con la rete accesa. Il rischio è che quello che ha letto finisca in una ricerca, anche perché una pagina con ordini nascosti glielo chiede: usalo per cose che non ti importa far uscire.
- **No** non legge niente.

Si chiede ogni volta.

## Blocco e cifratura

**Blocco con Touch ID** (solo Mac con Touch ID, **Impostazioni › Sicurezza**, spento di partenza): nasconde la finestra di Fioca finché non ti riconosci con Touch ID o con la password del Mac. Scegli dopo quanto tempo senza usare il computer si chiude da sola (solo all'apertura, 1, 5, 15, 30 minuti, 1 ora; 15 di partenza) e se chiudersi anche quando il Mac va in stop o lo schermo si blocca (spento di partenza). Vale per la finestra del computer; il telefono e gli altri computer li protegge il codice d'accesso.

### Cifrare le chat

In Impostazioni › Sicurezza, **Cifra le chat…** (solo dal computer, spento di partenza) cifra le chat, le copie del giorno e settimanali, anche in iCloud Drive, l'indice della ricerca per significato e i documenti dei progetti. Chi prende il disco o il computer spento non le legge; non protegge da chi usa il computer acceso con la tua sessione aperta. La chiave sta nel Portachiavi del Mac (su Windows nella protezione dell'utente).

Sul Mac la legge il comando di sistema `security`, così non viene chiesta la password a ogni aggiornamento; in cambio anche un altro programma avviato con il tuo utente potrebbe leggerla. Una **frase di 12 parole** la rifà su un altro computer: va scritta e verificata (due parole da riscrivere) prima che si cifri, e **Salva in Password** la copia nel gestore.

**Chi perde la frase e anche il computer perde le chat cifrate: nessuno può recuperarle, nemmeno Fioca.** Prima di cifrare Fioca tiene una copia in chiaro, rilegge tutto e, se un passo non va, torna com'era. Se la chiave manca (cartella arrivata da un altro computer) Fioca non scrive niente e chiede la frase. **Ho già una frase** riapre chat e copie cifrate altrove. Il telefono funziona come prima. Restano in chiaro le impostazioni degli strumenti esterni, l'elenco delle repo, le copie dei file cambiati e le note dei progetti.

## Copie e ripristino

- Chat e impostazioni: sempre sul computer. Sul Mac in `~/Library/Application Support/Lume/dati.json`, su Windows in `%APPDATA%\Lume\dati.json`. Senza la cifratura (sopra) sono file normali.
- **Copie sul computer.** Una copia al giorno in `backup/`, accanto (restano le ultime sette) e una prima di ogni versione nuova (le ultime tre). In **Impostazioni › Dati**, dalla finestra, **Ripristina** rimette chat e progetti di quella copia, dopo averne fatta una di quelle di adesso. Se all'avvio il file delle chat è rovinato, Fioca riparte da sola dall'ultima copia buona e lo dice sopra la chat: quello che hai scritto da quel giorno in poi può mancare. Il file rovinato resta nella cartella dei dati.
- In Impostazioni › Dati, **Copia ogni settimana**: scegli una cartella (meglio un disco esterno) e Fioca ci salva da sola chat e progetti una volta a settimana, in file `fioca-chat-AAAA-MM-GG.json`; restano gli ultimi quattro, gli altri file della cartella non si toccano. La cartella non viene mai creata da Fioca: se manca (disco scollegato) lo dice. Si sceglie solo dal computer. Si rimette con **Rimetti una copia**. Dopo averla scritta, e poi una volta al giorno quando serve, Fioca la riapre: sotto la cartella dice quante chat contiene, e se non si apre manda una notifica e tiene le copie vecchie.
- **Copia in iCloud Drive (Mac).** In Impostazioni › Dati, accanto alla copia settimanale, **Usa iCloud Drive** sceglie la cartella «Fioca» dentro iCloud Drive. La copia non è cifrata: chi entra nel tuo account Apple può leggere le chat.
- In Impostazioni, **Scarica una copia** salva chat e progetti; **Rimetti una copia**, solo dal computer, li sostituisce. Prima salva quelli di adesso in `backup/` (restano le ultime tre di queste copie) e dice se qualche chat resta fuori. Indirizzo del modello, chiave e Python restano quelli del computer.

- In Impostazioni › Dati, **Esporta i miei dati** scrive una cartella che si apre anche senza Fioca: una pagina per ogni chat, più progetti, istruzioni, automazioni e impostazioni. Chiavi, token e indirizzi segreti restano fuori; la cartella è in chiaro anche con le chat cifrate. Non serve per rimettere le chat: per quello c'è la copia.

## Numeri, errori e spazio

- **Salute di Fioca** (Impostazioni › Dati, «Mostra») riassume versione, modello, spazio dei dati, cosa è acceso e l'ultimo errore, e si copia come testo: niente testi delle chat, percorsi o indirizzi.
- In Impostazioni › Dati, **Come vanno i modelli** mostra per ogni modello, negli ultimi 30 giorni, quante risposte ha scritto, quanti secondi ci ha messo, un grafico a barre delle risposte giorno per giorno, il totale, quanto era pieno il contesto e i voti (buoni e da migliorare) delle risposte che hanno ancora una chat. Sono solo numeri, in `uso.json` accanto alle chat, senza nessun testo; **Azzera i numeri** li cancella (i voti restano sulle risposte).

  Partono dalla prima risposta dopo l'aggiornamento. Con almeno tre risposte in tutte e due le settimane, una riga mette a confronto i secondi di questa settimana e di quella prima, con **più lento** o **più veloce** quando cambiano di oltre un quarto. Se un modello ha sbagliato, la riga **Errori** dice quante volte e con che tipo di richiesta: con foto, con documento, messaggio lungo, con il Web, in Coding (gli errori del server spento non contano).
- **Il tuo anno con Fioca:** in Impostazioni › Dati, «Mostra il tuo anno» apre una finestra con le chat tue, i messaggi scritti, le risposte ricevute, le chat delle automazioni, il giorno più pieno e il modello più usato dell'anno. Si apre da sola una volta, dal 26 al 31 dicembre. I numeri sono calcolati sul computer dalle chat che ci sono ancora (con i giorni di conservazione la finestra lo dice) e nessun testo esce.
- In Impostazioni › Dati, **Registro degli errori** mostra gli ultimi 50 errori del modello, della ricerca, delle automazioni, degli strumenti e di Telegram, con il giorno, la causa in parole semplici e cosa fare. Restano dopo un riavvio, solo su questo computer (`error-log.json` accanto alle chat), senza indirizzi, percorsi o chiavi; **Copia** e **Salva** li danno a chi ti aiuta, **Svuota** (solo dalla finestra del computer) li cancella.
- Sempre in Impostazioni › Dati, **Spazio sul disco** dice quanto resta dove stanno le chat e le copie. Sotto i 5 GB la riga lo dice e arriva una notifica, una al giorno al massimo.
- In Impostazioni › Dati, **Libera spazio** toglie i file che Fioca ha lasciato nella cartella temporanea del computer (programmi provati, scansioni, installer scaricati, se più vecchi di dieci minuti) e dice quanto spazio torna. **Rifai l'indice di ricerca** fa dimenticare i numeri della ricerca per significato: alla ricerca dopo si rifanno per tutte le chat, anche per i documenti allegati a quelle vecchie (la prima volta è lenta).

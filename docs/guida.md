# Guida a Fioca

Per installarla: [Installazione](installazione.md). Per scegliere il modello: [Quale modello](modelli.md). Qui «il computer» è quello su cui è installata Fioca, Mac o Windows.

## Voglio…

- [leggere le bollette e capire perché sono salite](guida/casa.md#bollette-di-luce-e-gas)
- [scrivere una disdetta o una lettera](guida/casa.md#scrivere-una-lettera)
- [sapere quando scade una garanzia o una polizza](guida/calendario.md#questa-settimana-e-oggi)
- [tradurre un contratto intero](guida/documenti.md#tradurre-un-documento-intero)
- [firmare o compilare un PDF](guida/documenti.md#lavorare-sui-pdf)
- [ripassare per un esame](guida/documenti.md#studio)
- [capire un vocale lungo e rispondere](guida/voce.md#vocali-di-whatsapp)
- [registrare una riunione](guida/voce.md#riunioni)
- [avere le notizie pronte ogni mattina](guida/calendario.md#il-digest)
- [usarla dal telefono](guida/telefono.md#collegare-il-telefono)
- [sapere cosa esce dal mio computer](guida/dati.md#cosa-resta-sul-computer)
- [fare una copia delle chat](guida/dati.md#copie-e-ripristino)

## Tutte le pagine

- [Primi passi](guida/primi-passi.md): lingua, primo avvio, aspetto, modello, aggiornamenti.
- [Scrivere e leggere le risposte](guida/chat.md): chiedere bene, scorciatoie, conti esatti, rifare e riscrivere, Scrivi con Fioca, tabelle e grafici.
- [Documenti, PDF e studio](guida/documenti.md): allegare, smistare i Download, tradurre, confrontare, firmare, ripassare.
- [Casa, spese e lettere](guida/casa.md): bollette, garanzie, preventivi, 730, lettere, mail, ricette, liste.
- [Voce, vocali e riunioni](guida/voce.md): dettare, ascoltare, vocali di WhatsApp, riunioni, traduttore a due.
- [Calendario, automazioni e promemoria](guida/calendario.md): la settimana, eventi e scadenze, il digest, richieste che partono da sole, Telegram.
- [Chat, progetti e memoria](guida/progetti.md): ritrovare le chat, cartelle con le loro istruzioni e documenti, cosa ricorda Fioca.
- [Dal telefono e da altri computer](guida/telefono.md): iPhone, Android, Comandi Rapidi, un computer che ne usa un altro, chi può entrare.
- [Cosa resta tuo: dati, copie e sicurezza](guida/dati.md): Web e letture private, modelli online, cifratura, copie, spazio.
- [Web, istruzioni e altre app](guida/web-e-istruzioni.md): ricerca sul web, contesto, testi pronti e procedure, piano, finestra rapida.
- [Coding, programmi e strumenti esterni](guida/coding.md): lavorare su una repo, modifiche ai file, programmi, MCP.

<a id="la-lingua"></a><a id="dagli-altri-dispositivi"></a>
Cerchi una funzione appena uscita? È nel [registro dei cambiamenti](../CHANGELOG.md).

## Problemi comuni

Per quasi tutto conviene cominciare da **Impostazioni › Controlla che sia tutto a posto**.

**Il computer blocca l'app al primo avvio.** Non è firmata: [ecco cosa premere](installazione.md).

**Ollama non è attivo.** Apri l'app Ollama (la lista «Prepariamo Fioca» ha il tasto **Apri Ollama**, o **Scarica Ollama** se non c'è), o scrivi `ollama serve` nel Terminale (su Windows: PowerShell). L'indirizzo in Impostazioni è `http://127.0.0.1:11434`. Intanto puoi scrivere lo stesso: il messaggio resta «in attesa» (con **Annulla**) e parte da solo appena Ollama risponde; dal telefono tieni aperta la pagina.

**Il modello non è installato.** `ollama pull` seguito dal nome che vedi in Fioca, per esempio `ollama pull gemma4:12b-it-qat`.

**Sul disco non c'è abbastanza spazio.** Lo dice **Prepariamo Fioca** quando scarica un modello: libera i GB indicati e premi di nuovo **Scarica**.

**La prima risposta è lenta.** Il modello va caricato in memoria. Se Ollama dice che non c'è memoria, chiudi altre app, abbassa la **Memoria della chat** o scegli un [modello più piccolo](modelli.md).

**Tutte le risposte sono lente.** Il modello è troppo grande per il computer, oppure **Ragiona** è acceso.

**La ricerca web non va.** In Impostazioni, **Python per la ricerca web** deve puntare a quello preparato per Fioca. Se manca, o manca la libreria: [Ricerca web](installazione.md#ricerca-web).

**Il telefono non si collega.** Controlla che Fioca sia aperta, che i dispositivi siano sulla stessa Wi-Fi (non su una rete ospiti) e che **Solo questo computer** sia spento. Se è acceso il codice, apri il link copiato dal computer. Chrome va ricaricato dopo aver concesso la rete locale. Se `lume.local` non risponde subito dopo un cambio di rete, aspetta qualche secondo. Su Windows controlla che la rete sia segnata come **privata** e che il firewall lasci passare Fioca.

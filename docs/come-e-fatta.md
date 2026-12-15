# Come è fatta Fioca

[In English](en/how-its-built.md)

Fioca è una chat per un modello di intelligenza artificiale che gira sul computer di casa, Mac o Windows. Qui ci sono le scelte tecniche principali con il loro perché, e il modo in cui viene costruita con gli agenti di programmazione senza perderne il controllo.

Per usarla basta la [guida](guida.md). Per metterci le mani: [Sviluppo](sviluppo.md).

## In una figura

```
 telefono e altri computer              finestra di Fioca
             |                                 |
             | rete di casa, porta 8787        | collegamento interno
             v                                 v
        +-------------------------------------------+
        |   Fioca sul computer: un solo programma    |
        +-------------------------------------------+
             |                |                 |
             v                v                 v
       Ollama o server    ricerca web      chat e impostazioni
       formato OpenAI    (un file Python)   (un file sul disco)
```

È scritta in TypeScript, con Electron e React. Il modello non è dentro Fioca: lo fa girare Ollama, oppure un server in formato OpenAI. La ricerca web è un piccolo file Python con una sola libreria, senza chiavi da comprare o registrare.

## Le scelte, e perché

### Il computer fa da server

Sul telefono non c'è niente da scaricare da uno store e non serve un account: si apre una pagina e si mette sulla schermata Home. L'interfaccia è la stessa nella finestra e nel browser. Cambia solo il ponte con cui parla al computer.

### Un solo elenco di operazioni

La finestra e gli altri dispositivi chiedono le stesse cose per strade diverse. L'elenco è uno (`src/shared/operations.ts`): se a un'operazione manca la firma o il codice, il controllo dei tipi si ferma.

Gli indirizzi delle operazioni non si rinominano. La pagina già sul telefono può essere più vecchia del computer che trova.

### Alcune cose solo dal computer

Chi è sulla rete di casa usa le chat, ma non tutto:

- scaricare un modello e installare la libreria della ricerca si può solo dalla finestra;
- anche far leggere un file del computer, e ogni volta Fioca chiede il permesso;
- indirizzo del modello, chiave, Python, giorni delle chat, apertura all'accensione e ripristino di una copia si cambiano solo da lì;
- dal telefono le automazioni si cambiano solo con il codice d'accesso acceso;
- la chiave del server è cifrata dal sistema e non arriva agli altri dispositivi.

Il modello non ha uno strumento per aprire i file. Così una pagina web letta durante una ricerca non può convincerlo a prenderne uno.

### La rete di casa

Di partenza è aperta senza codice, per scelta: il telefono si collega senza passaggi in più. Le Impostazioni lo dicono, e si può chiedere il codice o chiudere del tutto.

Un sito visitato nel browser, invece, non deve poter usare Fioca. Il server risponde solo se chiamato con un indirizzo o un nome di casa, e accetta modifiche solo dalla sua pagina o da quella pubblica di Fioca.

Quello che arriva dalla rete con la forma sbagliata si ignora, prima di finire su disco. E la pagina esegue solo il codice di Fioca, non quello arrivato da altrove.

Da sapere: sulla rete di casa il collegamento è in `http`, non cifrato. Fioca non è fatta per stare su internet.

### Non far ricominciare il modello

Un modello grande occupa molti GB, e rileggere una lunga chat prende tempo.

- La memoria della chat chiesta a Ollama (`num_ctx`) è la stessa in ogni richiesta, anche per il titolo e i suggerimenti. Se cambiasse, Ollama ricaricherebbe il modello.
- Nelle istruzioni di partenza non c'è niente che cambia di minuto in minuto. L'ora sta in coda a ogni messaggio: così Ollama può riusare quello che ha già letto.
- Per lasciare posto: la foto resta solo nel suo messaggio, le pagine web già lette vengono accorciate, i documenti lunghi si leggono a parti e **Compatta** riassume la chat.

### Pochi strumenti, e controllabili

- La **calcolatrice** è scritta in TypeScript e sa solo fare operazioni: non esegue codice scritto dal modello. Davanti a una virgola o a un «%» si ferma e fa riscrivere il conto, invece di indovinare. Sopra la risposta si leggono i numeri usati.
- La **ricerca** legge solo pagine pubbliche, e ricontrolla l'indirizzo a ogni reindirizzamento.
- Le **immagini** citate nelle risposte restano link: non si scaricano da sole.
- Una risposta fa al massimo otto passaggi.

### La stessa risposta su più schermi

Il computer scrive una risposta per volta e numera quello che succede. La finestra lo riceve subito, gli altri chiedono «dal numero N in poi». Ogni pezzo di testo dice dove va, quindi riceverlo due volte non lo raddoppia. Chi ha perso troppo rilegge tutto.

### Un file, non un database

Chat e impostazioni stanno in un file, `dati.json`. Si scrive prima una copia a parte e poi si sostituisce quella buona. Ogni giorno se ne salva una, restano le ultime sette, e se il file si rovina Fioca riparte dalla più recente.

### Il telefono si apre anche a computer spento

Il browser del telefono tiene la pagina per 30 giorni, rinnovati a ogni collegamento. Non per sempre: una versione venuta male non deve restare lì.

Un esempio di come si lavora: per un periodo, a computer spento, l'icona sull'iPhone restava nera. La causa era una riga di Fioca: il modo in cui rinfrescava la copia, in Safari, la rovinava. Prima il difetto è stato riprodotto con il motore di Safari, poi corretto, poi provato su un telefono vero.

### Automazioni semplici

Non c'è un servizio di sistema in più: finché è aperta, Fioca guarda ogni minuto se è l'ora di qualcosa, e ne esegue una per volta. Se il computer dormiva recupera entro otto ore, con tre tentativi al massimo. Un'ora già passata quando la accendi non fa partire niente subito: meno sorprese.

### Mac e Windows con lo stesso codice

Le differenze stanno in pochi punti: la finestra, il nome `lume.local`, la cartella di Python, l'aggiornamento. Dove manca uno strumento del sistema, come per `lume.local` su Windows, Fioca risponde da sé con poche righe. La regola vale in generale: niente librerie nuove se bastano poche righe.

### Aggiornamenti

L'app guarda l'ultima versione pubblicata su GitHub, chiede conferma e controlla che il file scaricato corrisponda. Gli installer non sono firmati con un certificato di Apple o di Microsoft: per questo la prima volta il computer avvisa.

## Come è costruita con gli agenti

Il codice è scritto insieme ad agenti di programmazione: intelligenze artificiali che leggono il progetto, lo modificano e lanciano i controlli. Il punto è che non decidano da soli le cose che contano.

### Un solo file di istruzioni

[AGENTS.md](../AGENTS.md) vale per tutti gli agenti: cos'è l'app, i comandi, la mappa del codice, come si scrive, le regole che dal codice non si vedono (per esempio quella su `num_ctx`). È uno solo, così le istruzioni non si sdoppiano.

### Cose per cui si chiede prima

- pubblicare una versione o la pagina web;
- scaricare modelli o altri file pesanti;
- cancellare o riscrivere chat, note o copie;
- riscrivere la storia del codice o cambiare chi può vedere il repository.

### Le chat vere non si toccano

La copia di sviluppo e quella di prova hanno cartella dati e porta proprie. `npm run prova` ne apre una con chat inventate, e si può avviare in modo che non possa nemmeno svegliare il modello. Anche i test lavorano in cartelle temporanee.

### Controlli prima di ogni commit

`npm run formatta` formatta codice e CSS con Prettier: si lancia prima di ogni commit e push. `npm run controlla` verifica il formato e i tipi, passa il lint ed esegue centinaia di test, senza bisogno di Ollama né di internet. Alcuni difendono proprio le regole di sopra: che da un altro dispositivo non si cambino i campi del computer, che un altro sito non possa mandare comandi, che `num_ctx` resti uguale.

`npm run e2e` costruisce l'app, la apre con chat inventate e un finto Ollama, manda un messaggio dalla finestra e dalla pagina del telefono (in WebKit, alla misura di un iPhone) e aspetta la risposta. Nella finestra prova anche stop, rifai, modifica, elimina e annulla, e la ricerca nella chat. La finestra di prova non si mostra (con `E2E_FOCUS=1` sì), così non copre il lavoro di chi usa il computer. La prima volta serve `npx playwright install webkit` (circa 85 MB).

Per contare quante volte l'interfaccia si ridisegna mentre arriva una risposta lunga: `node scripts/profileRenders.mjs` (con `--gia-costruita` se `out/profile` è già fresco). Costruisce l'interfaccia con `react-dom/profiling` in una cartella a parte, con 200 chat inventate, e `scripts/profileHook.js` ci mette il gancio di React che conta i componenti disegnati. Non fa parte dell'app, e `knip` lo segnala perché lo copia lo script.

### GitHub li ripete

A ogni modifica del ramo principale e a ogni proposta di modifica, GitHub rifà controlli e compilazione su [Linux, Windows e macOS](../.github/workflows/controlli.yml). Anche gli [installer](../.github/workflows/installer.yml) li costruisce GitHub: con l'etichetta di una versione finiscono in una bozza, che nessuno vede finché non viene pubblicata a mano.

### Lasciare tracce

Le procedure che si ripetono sono scritte una volta: [come provare l'app](../.claude/skills/prova/SKILL.md) e [come fare una versione](../.claude/skills/rilascio/SKILL.md). Ogni commit dice in una frase cosa fa e, se serve, perché. Ogni cambiamento che si nota ha una riga nel [CHANGELOG](../CHANGELOG.md).

Un agente alla volta su un ramo. Per lavorare in parallelo, ognuno ha la sua copia della cartella.

### Cosa i controlli non vedono

- Le prove automatiche dell'interfaccia (`e2e/`) coprono le strade principali, non tutto: va comunque guardata.
- Telefono, microfono, rete di casa e schermata Home chiedono un apparecchio vero. Quello che non è stato provato va dichiarato.
- I test non giudicano la bontà delle risposte del modello.
- L'installer di Windows non si può provare da un Mac.

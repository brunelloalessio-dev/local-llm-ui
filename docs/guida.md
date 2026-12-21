# Guida a Fioca

Per installarla: [Installazione](installazione.md). Per scegliere il modello: [Quale modello](modelli.md).

Dove qui si legge «il computer» è quello su cui è installata Fioca, Mac o Windows.

- [La lingua](#la-lingua)
- [La prima volta](#la-prima-volta)
- [Il modello](#il-modello)
- [Scrivere](#scrivere)
- [Chiedere bene a un modello piccolo](#chiedere-bene-a-un-modello-piccolo)
- [Allegati](#allegati)
- [Le risposte](#le-risposte)
- [Il contesto](#il-contesto)
- [Il digest](#il-digest)
- [Le mie istruzioni](#le-mie-istruzioni)
- [Liste da spuntare](#liste-da-spuntare)
- [Automazioni](#automazioni)
- [Il Calendario](#il-calendario)
- [Il piano](#il-piano)
- [Ricerche lunghe, diagrammi e memoria](#ricerche-lunghe-diagrammi-e-memoria)
- [Testi da rivedere, modifiche ai file e programmi](#testi-da-rivedere-modifiche-ai-file-e-programmi)
- [Coding: lavorare su una repo](#coding-lavorare-su-una-repo)
- [Strumenti esterni](#strumenti-esterni)
- [Web e letture dal computer](#web-e-letture-dal-computer)
- [Storico e progetti](#storico-e-progetti)
- [Dove stanno i dati](#dove-stanno-i-dati)
- [Scrivere a Fioca da Telegram](#scrivere-a-fioca-da-telegram)
- [Chiedere da altre app, sul computer](#chiedere-da-altre-app-sul-computer)
- [Strumenti e ricerca del modello](#strumenti-e-ricerca-del-modello)
- [Foto, voti e condivisione](#foto-voti-e-condivisione)
- [Dagli altri dispositivi](#dagli-altri-dispositivi)
- [Chi l'ha fatta e la licenza](#chi-lha-fatta-e-la-licenza)
- [Aggiornamenti](#aggiornamenti)
- [Problemi comuni](#problemi-comuni)

## La lingua

Fioca si può usare in italiano e in inglese. La lingua dei testi si sceglie in **Impostazioni › Generali**, **Lingua · Language**. Non sono solo le schermate:

- Fioca chiede al modello di rispondere nella lingua del tuo messaggio. Le sue istruzioni sono scritte in italiano e quanto i modelli le seguano non è stato provato: se una risposta arriva in una lingua diversa, chiedi la tua nel messaggio o in **Come rispondere**, nelle Impostazioni.
- Con Fioca in italiano la ricerca web chiede prima i risultati italiani e, se non trova niente, prova in tutto il mondo; in inglese cerca in tutto il mondo.
- **Leggi** usa la voce della lingua di Fioca. La dettatura ascolta nella lingua della casella, italiano o inglese.
- Il digest già pronto chiede le notizie dall'Italia e dal mondo.

## La prima volta

Chi installa da zero trova prima **Perché Fioca** (il nome, in breve; **Perché?** apre il resto), poi due domande, una per schermata: **Quanto restano le chat?** (già segnato: per sempre) e **Chi può entrare?** (già segnato: chiunque sulla Wi-Fi). La scelta ha il pallino pieno e si sposta anche con le frecce. Si possono cambiare poi nelle Impostazioni.

Il primo avvio, la chat, la barra a lato, le Impostazioni, le schermate di collegamento, le automazioni, i progetti, le notifiche, i menu e le finestre di dialogo compaiono in italiano o in inglese, secondo la lingua del dispositivo. In **Impostazioni › Generali**, **Lingua · Language** la fissa per tutti. Con **Automatica**, quello che scrive il computer (errori, righe di attività, passi sopra le risposte) segue la lingua del computer, anche sul telefono. Il modello risponde nella lingua del tuo messaggio, qualunque sia quella di Fioca. La ricerca web e **Leggi** seguono la lingua di Fioca: in italiano mettono prima i risultati italiani e usano la voce italiana, in inglese cercano in tutto il mondo e leggono in inglese.

Poi si apre **Prepariamo Fioca**: controlla Ollama, il modello, la ricerca web e il telefono, e ha i tasti per sistemarli ([come funziona](installazione.md#prepariamo-fioca)). Se qualcosa non va, in cima compare **Perché non funziona?**, con solo quello: il modello, la porta, la rete di casa, il Calendario, i Promemoria o Python. Una volta chiusa non torna da sola: la riapri da **Impostazioni › Controlla che sia tutto a posto**. Scaricare e installare si può solo dal computer, non dal telefono.

Nelle **Impostazioni** gli interruttori si salvano subito (se il salvataggio non riesce tornano com’erano e una riga lo dice); i campi di testo aspettano **Salva**.

**Prime prove**, in basso nello storico (la crocetta le toglie, **Impostazioni › Generali** le rimette), sono sei cose da provare: una domanda, una notizia dal web, una foto, un PDF, una cosa da ricordare, Fioca sul telefono. **Prova** scrive la richiesta nel riquadro; il segno compare quando arriva la risposta.

In cima alle Impostazioni c'è **Cerca nelle impostazioni**: scrivi una parola e restano solo le voci che la contengono, da tutte le schede. Ogni scheda ha le voci divise in gruppi con un titolo. In **Impostazioni › Generali › Aspetto di questo dispositivo** trovi **Misura del testo** (Piccola, Normale, Grande), **Tema** (Scuro, Chiaro, Carta, Contrasto alto, Come il sistema), **Movimento** (Come il sistema, oppure Meno, che spegne le animazioni) e **Carattere** (Normale, oppure Facile da leggere: lettere più semplici e più spazio tra lettere e parole, utile con la dislessia) e **Suono a risposta finita** (spento di partenza). Si ricordano per dispositivo: il telefono può avere il testo più grande del Mac. La misura piccola sul telefono non c'è, perché Safari ingrandirebbe da solo i campi.

## Il modello

Di partenza Fioca parla con Ollama su `http://127.0.0.1:11434` e usa `gemma4:26b-a4b-it-qat` con un contesto di 16384 token. È il valore pensato per un MacBook Air M5 da 24 GB: con meno memoria scegli un [modello più piccolo](modelli.md).

Il pallino in basso a sinistra dice se Ollama è attivo e se il modello è in memoria: **Ollama attivo**, **Modello non caricato** o **Ollama non attivo**. Se il modello non è in memoria, la prima risposta può richiedere un minuto. **Libera la memoria** lo toglie dalla memoria quando hai finito: resta installato. In Impostazioni › Modello, **Quanto resta acceso** lo scarica da solo dopo 5 minuti di silenzio, dopo 30 (com’è già) oppure lo tiene finché non usi **Libera la memoria**. Con un modello di Ollama Cloud di memoria non si parla, perché non si carica sul computer. In cima a Impostazioni › Modello, **Memoria del modello** dice quali modelli sono in memoria e quanto occupano rispetto alla memoria del computer, con lo stesso tasto.

Si possono scegliere gli altri modelli installati in Ollama, compresi quelli di Ollama Cloud dopo `ollama signin` (la chiave resta in Ollama). Il modello scelto sotto il riquadro vale per quella chat e diventa quello delle chat nuove, automazioni comprese. Un'automazione può avere il suo modello (campo **Modello** nella scheda): per esempio il digest su uno più grosso. Cambiare modello a ogni giro costa qualche secondo e la memoria che serve.

Sotto il riquadro c'è sempre scritto dove va la chat: **Resta su questo computer** (dal telefono: **Resta sul computer di casa**) oppure **Va online:** e dove, per esempio con un modello di Ollama Cloud. Se il server è un altro computer di casa (un indirizzo come `192.168.…` o un nome che finisce in `.local`) c’è scritto **Resta nella rete di casa:** e quale. Il numero **contesto** si può cliccare: accanto c'è una piccola candela che si accorcia man mano che il contesto si riempie (ambra oltre l'80%); un foglietto dice quanto prendono istruzioni e strumenti, quanto la chat e quanto resta, e da quando Fioca propone di riassumere. Le ricerche web escono comunque: sul telefono la riga lo ricorda quando **Web** è acceso.

In Impostazioni → Modello c’è l’elenco dei modelli di Ollama su questo computer, con quanto spazio occupano e quanto ne resta sul disco: **Usa** li sceglie per le chat nuove, **Elimina** li toglie dopo una conferma (quello in uso no, e solo dal computer). Una chat fatta con un modello eliminato va rifatta con un altro. Accanto al peso una parola dice se entra nella memoria del computer (o della scheda video, se Fioca la legge): **Entra** fino al 60%, **Al limite** fino all'80%, **Troppo grande** sopra. È solo un'indicazione: niente viene bloccato. Per **scaricare un modello nuovo**, in fondo al menu del modello sotto il riquadro c'è **Scarica un modello…** (solo nella finestra del computer, con Ollama): si apre un elenco di modelli adatti a Fioca, prima quello consigliato per questo computer, con peso, la stessa parola su quanto entra e una riga su cosa sa fare, più un campo **Cerca su Hugging Face** (i risultati GGUF, con una stima del peso: il testo cercato esce dal computer e la finestra lo dice) e un campo per il nome di qualunque altro modello di Ollama, sotto il quale compare «circa N GB» se il nome dice la grandezza. Sul Mac con chip Apple, un modello che Ollama ha anche per il suo motore MLX compare due volte, con «Versione MLX, più veloce su questo Mac»: la versione MLX viene prima solo se entra comodamente nella memoria, altrimenti subito dopo (su un Mac da 24 GB la `gemma4:26b-mlx`, 18 GB, è risultata più lenta della solita). **Scarica** mostra l'avanzamento (con **Ferma**); alla fine il modello è nel menu e **Usalo in questa chat** lo mette nella chat aperta. Il modello delle chat nuove non cambia. **Prova** (solo dal computer) fa al modello dodici domande fisse e dice quante volte sceglie lo strumento giusto e quanti secondi ci mette: carica il modello in memoria, e ci vuole un paio di minuti. L'esito resta, con la data, in **Impostazioni › Dati › Come vanno i modelli**, e accanto al modello compare «provato il…». Appena scrivi qualcosa nel riquadro, se il modello della chat non è in memoria, Fioca comincia a caricarlo: sotto il riquadro una candela piccola dice «Carico…», e la prima risposta arriva prima. Se il modello della chat non è ancora in memoria e il computer ha poca memoria libera, sopra il riquadro una riga lo dice prima che tu mandi: chiudere qualche programma aiuta.

In Impostazioni si può passare a un server in formato OpenAI (`/v1`). Se LM Studio o Jan sono già aperti sul computer, Fioca li trova da sola e basta scegliere **Formato OpenAI** e toccare «Usa…» (con Jan, accendi prima il suo server locale e lascialo senza chiave). In tutti e due porta il contesto del modello ad almeno 16.000: [come si fa](modelli.md#con-lm-studio-o-jan). Per LM Studio di solito è `http://127.0.0.1:1234/v1`, senza chiave. OpenAI e OpenRouter vogliono la chiave: resta sul computer, cifrata dal sistema, e il telefono non la vede. Se l'indirizzo non è il computer, le chat escono dal computer e la scritta sotto il riquadro lo dice. Con un server OpenAI il pallino dice solo se risponde, e il ragionamento si vede solo se il server lo manda.

## Scrivere

- **Invio** manda, **Maiusc+Invio** va a capo. **Stop**, o **Esc**, ferma la risposta: quello che è già scritto resta, e **Continua**, sotto la risposta, la riprende da lì. Lo stesso se Fioca si chiude o si blocca mentre scrive, o il computer si spegne: la risposta viene salvata ogni 15 secondi e, alla riapertura, sotto quello che era già scritto compare «Fioca si è chiusa mentre scriveva.» con **Continua**.
- ⌘K (Ctrl+K su Windows e nel browser) apre un riquadro per saltare a una chat, anche da una parola scritta dentro, o a un comando: Nuova chat, Impostazioni, Automazioni, Liste, Raccolta, Prime prove. Sotto **Le tue cose** trova anche le voci delle liste, i documenti dei progetti (dal nome), le riunioni, il testo delle istruzioni e quello che c'è nella Raccolta. Frecce per scegliere, Invio per aprire, Esc per chiudere. Passando sopra un tasto con la sola icona compare cosa fa, con la sua scorciatoia se ne ha una.
- Nella finestra, ⌘F (Ctrl+F su Windows) cerca nella chat, il menu **Vista** ingrandisce il testo, e la finestra si riapre dove l'avevi lasciata. Su Windows il menu compare premendo **Alt**.
- Nel campo del messaggio, la **freccia su** (con il cursore all'inizio) riprende i messaggi già mandati in quella chat, uno alla volta; la **freccia giù** torna avanti, fino a quello che stavi scrivendo.
- **Una bozza per chat:** quello che stai scrivendo resta nella sua chat anche se ne apri un'altra, e una piccola matita lo segnala nella barra. Resta su quel dispositivo.
- **?**, fuori dal campo del messaggio, mostra l'elenco delle scorciatoie (lo trovi anche in ⌘K, come «Scorciatoie da tastiera»).
- In alto a destra restano la ricerca, la penna e il menu **⋯** (condividi la chat, chat temporanea, Coding, cosa resta sul computer; sul telefono anche la ricerca). La penna apre una chat nuova (⌘N sul Mac, Ctrl+N su Windows). La conversazione di prima sale in faville nella candela, che poi segue il mouse o il dito e si ravviva mentre scrivi. Con «riduci movimento» attivo nel sistema è tutto fermo.
- **Web** è acceso sulle chat nuove. Il modello cerca per fatti e notizie, non per riscrivere o spiegare. Mentre lavora, accanto alla candela si legge cosa sta facendo e i siti letti compaiono uno a uno. A risposta finita resta una riga sola sopra la risposta, per esempio **Ragionato 12 s · Ho letto 3 pagine**, che si può aprire; le fonti stanno sotto. Al massimo 8 passaggi: se non bastano, **Continua** va avanti.
- Sul telefono **Web**, **Ragiona** e **Piano** stanno dietro un tasto solo, accanto al modello: mostra le icone di quelli accesi.
- **Ragiona** aggiunge un passaggio prima della risposta. È più lento.
- Per i conti il modello ha una calcolatrice, anche con **Web** spento. Sopra la risposta compare **Ho fatto i conti**: aprendolo si leggono i numeri che ci ha messo dentro, che è la cosa da controllare. Serve un modello che sappia usare gli strumenti.
- Oltre ai conti (anche con radici e logaritmi), il modello ha strumenti che il programma esegue esattamente: **conversione di unità** (lunghezze, pesi, temperature, byte…; il denaro no), **date** (differenze, scadenze, giorni lavorativi, feste italiane con la Pasqua) **fusi orari e ore di lavoro**, **numeri in lettere** e **conteggio di parole e caratteri**, **rata del mutuo e interesse composto**, e **controllo di JSON, CSV, tabelle, IBAN, partite IVA e codici fiscali** (se sono scritti bene, non se esistono; dal codice fiscale legge anche la data di nascita). In più: una **data detta a parole** («martedì prossimo alle 15», «tra tre settimane») diventa una data esatta; **statistiche** su un elenco (media, mediana, deviazione, moda, percentile); sui fogli Excel e CSV i **totali per gruppo** («per categoria», o per mese se la colonna è una data); **equazioni, sistemi lineari, derivate, semplificazioni e aree** (strumento «risolvi»: fino al secondo grado in modo esatto, oltre con i numeri, e lo dice); **numeri di telefono** controllati e riscritti col prefisso. Compaiono come passi sopra la risposta, con il risultato dentro.
- Modalità e modello stanno nella capsula sotto il riquadro. **Digest notizie**, **Recap** e **Analisi** usano il prompt nel file `llm-locale/prompt_sistema.md` dentro la cartella Documenti, se c'è, altrimenti quello dentro l'app.
- Il microfono, accanto a **Ragiona**, detta nella lingua della casella (italiano o inglese). **Sul Mac con macOS 26 o più nuovo**, nella finestra di Fioca usa il riconoscimento vocale di Apple, tutto sul computer; al primo uso macOS chiede il permesso del microfono, e serve il modello vocale della lingua (si scarica da Impostazioni di Sistema › Tastiera › Dettatura: Fioca non lo scarica da sola). Dove non c'è, si prova il riconoscimento del browser, e la voce può uscire dal computer. Nella finestra su Windows, o senza Apple, si usa la dettatura del sistema: tasto Windows + H, oppure Impostazioni di Sistema › Tastiera › Dettatura sul Mac. **Dal telefono** il tasto risponde «non ancora abilitato»: serve un indirizzo https; per ora usa il microfono della tastiera.

Il modello riceve sempre la data di oggi e l'ora di ogni messaggio, con il fuso orario del computer su cui è installata Fioca.

## Chiedere bene a un modello piccolo

Un modello che gira sul tuo computer è più piccolo di quelli online: va meglio con richieste strette.

- **Una cosa per volta.** «Riassumi questo testo», poi «ora fanne tre punti per una mail» funziona meglio di un messaggio solo con quattro richieste.
- **Dì com'è fatta la risposta.** «In cinque righe», «come elenco», «in una tabella con tre colonne»: il modello non deve indovinare.
- **Metti il testo dentro il messaggio o allegalo.** Non conosce i tuoi file né il tuo lavoro finché non glieli dai.
- **Un esempio vale più di una spiegazione.** Scrivi una riga come la vuoi e chiedi «fai lo stesso per queste».
- **Per i conti, le date e le unità lascia fare agli strumenti:** chiedi «quanti giorni lavorativi tra il 3 e il 28?» e leggi il passo sopra la risposta.
- **Se la risposta devia, correggi e riprova** con un messaggio breve («più corta», «in italiano»), o usa **Rifai con…**.
- **Comandi veloci.** Scrivi **/** nel messaggio: sotto le tue istruzioni compaiono i comandi **/nuova**, **/web**, **/ragiona**, **/piano**, **/riassumi-chat** e **/modello** (con il nome del modello). Agiscono sulla chat e non vanno al modello; un'istruzione tua con lo stesso nome vince.
- **Non sai da dove cominciare?** Scrivi **/esempi** nel messaggio: si apre un elenco di richieste ben fatte, e un clic mette il testo nel campo, con le parti tra parentesi da cambiare.
- **Una richiesta che ripeti spesso** diventa una procedura (menu **Altro › Questa chat › Salva come procedura**, o **Le mie istruzioni**).

## Allegati

Il **+** allega **Foto** o **Documento**: fino a quattro foto e fino a quattro documenti per messaggio. Sul computer le foto si incollano nel riquadro e un file si trascina sulla chat; dal telefono la foto si scatta o si sceglie. **Fotografa una finestra…** (solo sul computer) mostra le finestre aperte: ne tocchi una e una foto sola di quella va nel messaggio, che comincia già con «In questa finestra, dove clicco per …»; il modello la guarda e spiega i passi, non clicca mai. Serve un modello che vede le immagini, e se è online la finestra lo dice prima. La prima volta macOS chiede il permesso: **Impostazioni di Sistema › Privacy e sicurezza › Registrazione schermo**, poi si chiude e si riapre Fioca. Su Windows non serve. Sul Mac c'è anche **Da iPhone (foto o scansione)**: si apre una finestrella, tasto destro, «Importa da iPhone o iPad» (Continuity Camera: iPhone vicino, stesso account Apple). Accanto a una foto allegata la **matita** la apre in grande per segnarla: **Cerchio** e **Freccia** dicono al modello dove guardare, **Copri** annerisce una parte privata (nella foto che parte non c'è più). La freccia indietro toglie l'ultimo segno, **Fatto** mette la foto segnata al posto dell'altra. Dopo una domanda come «dove clicco per…» su una finestra fotografata, sotto la risposta c'è **Fatto, e adesso?**: fotografa di nuovo quella finestra, una volta sola, e chiede il passo dopo; **Ho finito** chiude la guida. Nella finestrella veloce la fotocamera prende la finestra che stavi guardando (**Un'altra** passa alla successiva), e riaprendola a metà guida la ritrovi com'era.

- La **foto** la guarda il modello in quel messaggio. Resta visibile in chat, ma nei messaggi dopo non la rivede.
- Il **documento** è un PDF, un file Word (`.docx`) o Excel (`.xlsx`) o un file di testo, fino a 20 MB: si leggono 150.000 caratteri e, di un PDF, le prime 120 pagine. Di un Word arrivano anche intestazioni e piè di pagina, le note (con «[nota 1]» dove stanno), i commenti con chi li ha scritti e le parole commentate, i riquadri e i numeri dei grafici; di un Excel anche i fogli nascosti (segnati), i commenti delle celle e i grafici, e una cella unita ripete il suo valore in ogni riga. I vecchi `.doc` e `.xls` si leggono nella finestra del computer (dal telefono no: lì va salvato come `.docx` o `.xlsx`). In un PDF ogni pagina letta è segnata con `[pagina N]`: se la risposta cita una pagina, quel numero viene da lì. Nella finestra del computer, se il PDF è ancora al suo posto, la citazione diventa un chip «p. 2» e un clic apre il PDF a quella pagina (è l'ultimo PDF allegato prima della risposta). Dal telefono resta testo semplice. Non è ancora provato con un modello vero né con più PDF nella stessa chat. Il suo testo resta nel contesto della chat, quindi si possono fare altre domande. Con un Excel o un CSV i conti li fa Fioca: a «quanto ho speso di gasolio?» il modello sceglie la colonna e le righe, e somma, conteggio, media, minimo o massimo sono esatti; sopra la risposta compare «Ho fatto i conti sulla colonna», con le righe contate e lasciate fuori. Un PDF che è una scansione, senza testo, si allega come foto delle sue pagine (al massimo 4, con un modello che vede le immagini). Con un documento solo e il campo vuoto può comparire un tasto, **Somma**, **Scadenze** o **Cosa devo fare?**, che manda la domanda. Una **fattura elettronica** (XML, anche `.p7m`) viene scritta in poche righe: fornitore, cliente, righe, imponibile, IVA, totale e scadenza. La firma non viene verificata. Un'**email salvata** (`.eml`) viene scritta con mittente, destinatari, data, oggetto e testo; di un messaggio solo HTML resta il testo, e gli allegati dell'email non si leggono.
- **Guardare quello che hai allegato:** un clic su una foto la apre a tutta finestra (pizzico, rotellina con Ctrl, doppio clic, trascinamento); un clic su un documento apre il PDF pagina per pagina, oppure il testo che Fioca ha letto. **Mostra nella cartella** apre dove sta il file. Fioca ricorda solo dov’era: se lo sposti resta il testo. Vale per i file allegati dalla finestra del computer; dal telefono si vedono le foto e il testo.
- Dopo una dettatura compare **Sistema** sotto il campo: il modello di tutti i giorni toglie le esitazioni e mette la punteggiatura, e vedi il testo prima e dopo. Il campo cambia solo con «Usa il testo sistemato».
- Un **memo vocale** (`.m4a`, `.mp3`, `.wav`…) si allega come un documento: sul Mac, con macOS 26 e il riconoscimento vocale italiano installato (Impostazioni di Sistema › Tastiera › Dettatura), Fioca ne scrive le parole sul computer, senza internet, e propone «Riassumi questa registrazione…» nel messaggio. Su Windows serve whisper.cpp: metti `whisper-cli.exe` e un modello `ggml-….bin` nella cartella `whisper` dei dati di Fioca. Fioca gli passa il suono in `.wav`, il solo formato che legge (fino a 30 MB per file). Un'automazione che tiene d'occhio una cartella trascrive anche i memo nuovi (sul Mac).
- **Vocali di WhatsApp** (`.opus`, `.ogg`): si trascinano sulla chat o si allegano, uno o più insieme, anche dal telefono (dal telefono fino a 16 MB l'uno, che per WhatsApp sono ore). Le parole le scrive il computer che fa da server, senza internet, e il suono non si tiene. Più vocali diventano un allegato solo, in ordine di data, ognuno col giorno, l'ora e il nome; quando il nome dice solo il giorno (Android), l'ora non c'è. Tocca l'allegato per leggere e copiare il testo, o premi **Riassumi**. Sul Mac serve il riconoscimento vocale di macOS 26, su Windows whisper.cpp (vedi sopra).
- Di **Word** si leggono testo, elenchi e tabelle; non intestazioni, note a piè di pagina, commenti e immagini. Di **Excel** i fogli visibili, con il risultato delle formule salvato nel file (Fioca non ricalcola); date scritte come 2026-03-15; niente grafici né fogli nascosti. I vecchi `.doc` e `.xls`, e i file con password, non si leggono.
- **Ricette:** chiedi una ricetta e compare una scheda. **−** e **+** cambiano le persone e le dosi si ricalcolano (uova e cucchiai a mezzi e quarti); tempi di cottura e misura della teglia restano da valutare. Un tempo scritto in un passo («18 minuti») è un tasto che fa partire un timer: compare in fondo alla chat, suona anche a pagina chiusa e si può annullare. **Metti in lista** aggiunge gli ingredienti, con le dosi, alla lista **Spesa**.
- **Presentazioni:** allega un documento, o di' l'argomento, e chiedi «fammi 6 diapositive». Sulla scheda ci sono le diapositive in piccolo, la prima è la copertina: toccane una per correggere il titolo e i punti (uno per riga) o premi **Togli questa**. **Salva .pptx** crea il file, con sfondo bianco, da aprire e rifinire in PowerPoint o Keynote; immagini e temi non ci sono.
- **Scrivere una lettera:** chiedi «scrivi la disdetta della palestra», o allega il contratto e di' «scrivi la disdetta». Sulla scheda correggi mittente, destinatario, luogo e data, oggetto, testo e chiusura. Fioca non inventa indirizzi né numeri: quello che non hai scritto tu, o che non è nel contratto, resta vuoto (o «________» nel testo) e lo dice. Se ha letto altro, come una foto o una ricerca, lascia quello che ha trovato e ti dice di controllarlo. **Tienilo su questo computer** ricorda il mittente per la volta dopo, chiuso a chiave e fuori dalle copie; togli la spunta per farlo dimenticare. **Metti la firma** usa quella tenuta, o te la fa disegnare. Se è una disdetta e il contratto allegato dice scadenza e preavviso, sotto c'è l'ultimo giorno per mandarla: lo calcola Fioca, non il modello. **Salva PDF** la impagina su un foglio A4, **Salva Word** fa un `.docx` da rifinire. Dal telefono si salvano tutti e due, senza firma e senza mittente tenuto.
- **Rispondere a una mail:** incolla il testo di una mail, o allega il file `.eml` e premi **Rispondi**. Sulla scheda correggi destinatario, oggetto e testo; **Apri in Mail** (su Windows **Apri nella posta**) apre il tuo programma di posta con la bozza, **Copia** prende il testo. Fioca non manda mai niente: la spedisci tu. Se il testo è troppo lungo per passare da solo, è già copiato: incollalo. Dal telefono si apre la posta del telefono.
- **Salvare un contatto:** manda la foto di un biglietto da visita, o un testo con i recapiti, e chiedi «salvami questo contatto». Sulla scheda correggi i campi (da una foto si può leggere male): sotto il numero c'è scritto se può esistere e com'è col prefisso. **Scarica contatto** salva un file `.vcf` che la rubrica del telefono e del computer apre. Funziona anche dal telefono.
- **Firmare un PDF:** con un PDF allegato chiedi «voglio firmarlo», poi **Metti la firma**. La disegni sul foglio bianco tenendo premuto il mouse o il trackpad, oppure **Da foto** la prende da una foto di un foglio bianco. Compare in basso nell'ultima pagina: trascinala dove va, tira il pallino per cambiarne la misura, cambia pagina con le frecce e **Metti anche qui** se serve su più pagine. Con **Tienila per la prossima volta** resta su questo computer, chiusa a chiave e fuori dalle copie; per farla dimenticare, **Rifai la firma** e togli la spunta. È un disegno, non una firma digitale: dove serve quella (SPID, firma qualificata) non basta.
- **Foto in PDF e numeri di pagina:** manda le foto di un documento e chiedi «fanne un PDF»: ogni foto diventa una pagina A4, e si possono unire ai PDF allegati. In ogni scheda PDF il menu **Senza numeri** mette i numeri di pagina, al centro o a destra.
- **Scheda PDF:** con uno o più PDF allegati, chiedi «uniscili in uno solo», «tieni le pagine 1-3 e 5», «gira la seconda pagina», «dividilo in due» o «compila il modulo: mi chiamo…». Sotto la risposta compaiono le pagine in piccolo: tocca una pagina per girarla o toglierla. Per un modulo ci sono i suoi campi, da correggere prima di salvare. Il PDF nuovo lo scrivi tu con **Salva PDF…**, dove vuoi (dividendolo scegli la cartella); quello allegato non cambia mai. Funziona dalla finestra sul computer, finché il file allegato è ancora al suo posto. Un PDF con password non si apre, e la copia di un PDF firmato perde la firma digitale; se unisci o dividi un PDF con un modulo, nel nuovo le risposte si leggono ma non si cambiano più. La scheda lo dice.
- **Schede di studio:** con un documento allegato, chiedi di ripassarlo o di farti un quiz. Sotto la risposta arrivano domande e risposte, una alla volta: **Mostra la risposta**, poi **La sapevo** o **Da ripassare**. Alla fine dice quante ne sapevi e **Ripassa** rifà solo quelle sbagliate. Quelle sbagliate si ricordano: dal menu della chat, **Schede di studio** riapre il mazzo e **Ripassa le sbagliate** solo quelle, anche un altro giorno. Restano nella chat, quindi anche nelle copie. **Interrogami:** sotto ogni domanda puoi scrivere la tua risposta; **Correggi** mostra quella della scheda con le parole che mancavano («Mancava: 1648») o dice che c'era tutto l'essenziale. Il confronto lo fa Fioca, parola per parola, senza il modello: funziona anche dal telefono e senza rete.
- Se non entra intero (circa 39.000 caratteri con il contesto predefinito) il riquadro scrive **lo leggo a parti**: il modello prende appunti su ogni parte e risponde da quelli. Ci mette di più, e nei messaggi dopo ricorda gli appunti, non il testo.

### File e cartelle del computer

Nella finestra, sul computer, si può anche scrivere nel messaggio il percorso di un file o di una cartella (o un indirizzo `file://`). Prima di inviare, Fioca chiede il permesso e mostra che cosa sta per aprire: **Consenti**, **Invia senza leggere** o **Annulla**.

- Di un file legge il contenuto, come se lo avessi allegato: PDF, Word (`.docx` e il vecchio `.doc`), Excel (`.xlsx` e il vecchio `.xls`), testi (anche codice) e foto.
- Di una cartella legge i file di quel livello: testo, PDF, Word (`.docx`, `.doc`) ed Excel (`.xlsx`, `.xls`), fino a 20 file e 150.000 caratteri. Le sottocartelle e gli altri file restano solo nomi. Se il testo non entra nel contesto, lo legge a parti, come un documento lungo.
- Il modello non apre niente da solo, e dal telefono non si può chiedere.
- Se il modello di quella chat va online, il riquadro del permesso dice che il contenuto uscirà dal computer.
- Quello che legge resta salvato nella chat, come un allegato.

Per copiare un percorso: sul Mac ⌥⌘C nel Finder, su Windows **Copia come percorso** con il tasto destro. Si può anche trascinare il file sulla chat.

## Le risposte

Una **tabella** si ordina toccando il nome di una colonna: una volta crescente, due decrescente, tre torna com'era; numeri, euro, percentuali e date si ordinano per valore. Da sei righe in su la lente accanto a **CSV** apre **Filtra**: restano le righe che contengono tutte le parole scritte, e accanto c'è quante sono. **Copia** e **CSV** prendono le righe come le vedi. **Foglio** apre la tabella a tutto schermo come un foglio di calcolo: doppio clic (o scrivi) su una cella per cambiarla, Invio per tenerla; le formule sono **SOMMA**, **MEDIA**, **MIN**, **MAX**, **CONTA**, **ARROTONDA**, **SE** (`=SE(C2>50;"cara";"ok")`), **SOMMA.SE** e **CONTA.SE** (`=SOMMA.SE(B2:B9;"Casa";C2:C9)`, anche con `">50"` e `"*luce*"`), **CERCA.VERT** (con `FALSO` in fondo cerca il valore esatto), **OGGI**, **GIORNI**, **DATA.DIFF** (con `"Y"`, `"M"` o `"D"`) e i conti con le celle (`=C2*1,22`, o `=B2-A2` per i giorni tra due date); valgono anche i nomi inglesi, e la barra **fx** mostra la formula della cella scelta. Sotto c'è una riga vuota per i totali. Tocca la lettera di una colonna per ordinare la tabella (i totali restano in fondo), aggiungere o togliere una colonna; il numero di una riga per aggiungerla o toglierla: le formule si aggiornano da sole. ⌘Z (Ctrl+Z su Windows) o la freccia in alto annullano. **Scarica .xlsx** salva il foglio con le formule, che Excel ricalcola. Le modifiche restano lì, e la chat non cambia; per non perderle premi **Tieni** (vedi **Raccolta**). Lo stesso dal menu **Scarica** della tabella delle spese, con **Apri come foglio**. Anche un Excel o un CSV **allegato** si apre così: tocca il file nel messaggio, poi **Apri come foglio** (con più fogli, un menu li elenca); le formule del file arrivano già come risultati, e di un foglio lungo si aprono le prime 499 righe. Tra i valori di una formula va bene sia `;` sia la virgola all'inglese: `=SOMMA(A1;2)` e `=SOMMA(A1,2)` danno lo stesso. Il tasto **Copia**, in alto alla tabella delle spese: incollata in Excel, Numbers o un foglio Google finisce nelle celle. Una cella che il foglio calcolerebbe come formula (per esempio se comincia con `=`) arriva con un apostrofo davanti, così resta testo.

Sotto ogni risposta ci sono **Copia**, (sull’ultima) **Rifai** e **Riscrivi**, e un menu **Altro**. In **Altro** le cose frequenti sono subito in vista (**Leggi**, il segnalibro, **Ricontrolla**) e il resto sta in tre gruppi: **Condividi ed esporta** (la risposta in .md, .pdf o .docx; tutta la chat in .md, .html, .pdf o .docx; il Word ha titoli, elenchi e codice semplici; PDF e Word solo dal computer), **Vota la risposta** e **Questa chat** (**Cosa ho deciso finora**, **Continua da qui**, **Dirama**). Nel menu di una chat dell’elenco, **Aggiungi qui una chat** ne mette un’altra in fondo a quella e la manda nel Cestino. Sopra una tabella, **CSV** la salva come file. I tasti sono tutti uguali; su una risposta vecchia, sul computer, compaiono passandoci sopra con il puntatore (sul telefono si vedono sempre). L’ultima risposta ha in più:

- **Rifai**, che ne scrive un'altra e tiene le due precedenti: le frecce passano dall'una all'altra, con il nome del modello che l'ha scritta. Con la freccia accanto a Rifai la rifai con un altro modello (la chat poi lo tiene). Il modello ricorda l'ultima.
- **Riscrivi**: **Più corta**, **Più lunga**, **Più semplice** e **Traduci** (italiano, inglese, spagnolo, francese, tedesco) rifanno l’ultima risposta senza che tu debba chiedere. La chat non mostra nessuna richiesta tua; la risposta di prima resta tra le versioni, così si può tornare indietro. Sotto una traduzione, **Accanto all’originale** apre le due versioni affiancate, paragrafo per paragrafo.
- **Leggi** (diventa **Stop**) solo sull'ultima. Con la voce del sistema; sul computer, se in Impostazioni › Generali hai scaricato **Voce naturale per «Leggi»** (Piper, circa 300 MB, una volta sola), con una voce più naturale, sempre senza internet. **Togli** la cancella.
- **Confronta** (l'icona con due colonne accanto alle frecce delle versioni): affianca una versione precedente e quella nella chat; **Tieni questa** mette la precedente nella chat, e quella che c'era prende il suo posto, così si può tornare indietro. Se i due testi hanno lo stesso numero di paragrafi (per esempio una traduzione), i paragrafi stanno riga per riga; dal telefono le due colonne vanno una sotto l’altra.
- **Metti un segnalibro**, in **Altro**: scrivendo «segnalibri» in ⌘K li vedi tutti, di tutte le chat, e un'altra parola cerca anche dentro i loro testi. Sul computer, se la chat aperta ne ha, una stella con il numero nella barra in alto li elenca e porta al messaggio.
- **Apri a lato**, nel menu (⋯) di una chat dell'elenco, trascinandola sul bordo destro della chat o con ⌘-click (Ctrl-click su Windows): la mette in un pannello a destra di quella aperta, con i suoi messaggi e il suo campo. È una chat vera: quello che scrivi resta. Col **+** si allegano foto e documenti anche lì. Il pannello resta mentre apri altre chat al centro; **⤢** la porta al centro, **×** chiude il pannello e la chat rimane nell'elenco. Il computer risponde a una chat per volta, quindi una aspetta l'altra; sotto il campo c'è scritto dove vanno le domande e, se le due chat usano modelli diversi, quale risponde. Le schede da toccare (un evento, un PDF) si usano aprendo la chat al centro. Serve una finestra larga almeno 900 px: sul telefono non c'è.
- **Chiedi a margine**, in **Altro › Questa chat**: una domanda al volo su quella risposta, che il modello ha davanti. Su una finestra larga sta in un pannello a destra, su una stretta e sul telefono in un foglio dal basso; la chat resta aperta e non cambia. La risposta a margine mostra le ricerche, le fonti e le schede che chiedono il permesso (Calendario, documenti, programmi esterni). **Chiudi** (o un tocco fuori dal foglio) fa sparire tutto; **Tieni** la trasforma in una chat vera, col titolo preso dalla domanda, e la apre: in cima c'è **Apri la chat originale**.
- Sul telefono i fogli che salgono dal basso si chiudono anche tirandoli giù dalla maniglia in cima.
- **Dirama**, in **Altro** sotto ogni risposta: copia la chat fino a lì in una chat nuova, e l'originale resta com'è.
- **Continua da qui con un riassunto**, in **Altro** (dalla terza risposta in poi): il modello riassume la chat fino a quella risposta e si apre una chat nuova che parte da quel riassunto, per una chat diventata lunga. In cima c'è un riquadro con il nome della chat di prima, **Apri la chat originale** e il riassunto. L'originale non cambia. Con un modello online non si può se la chat contiene letture del Calendario, di una repo o di programmi esterni.
- **Ricontrolla**, in **Altro**: il modello rilegge la risposta, corregge quello che trova e chiude con una riga «Controllo:».
- **Cosa ho deciso finora**, in **Altro**: un pannello a lato raccoglie le decisioni, le cose da fare e i fatti della chat. La prima volta li scrive da solo; **Aggiorna** li riscrive, **Copia** li copia.
- Dopo un **pollice in giù** sull'ultima risposta puoi dire **cosa non andava** (sbagliata, inventata, troppo lunga, senza strumenti): i motivi si contano in Impostazioni › Dati, **Come vanno i modelli**.

Se una risposta si ferma per un errore, sotto compare una scheda che dice cosa è successo e **cosa puoi fare**, con i tasti giusti: riprovare, aprire le impostazioni, scegliere un altro modello o continuare da dove si era fermata. Se lo stesso modello sbaglia due volte di fila, c'è anche **Riprova con** un modello più piccolo tra quelli installati (prima quello già in memoria): rifà la risposta con quello, e la chat lo tiene. La scelta guarda anche il tipo di richiesta: lascia fuori i modelli che ultimamente hanno sbagliato spesso su quel tipo, e con una foto o con il Web preferisce quelli che, secondo Ollama, vedono le immagini o usano gli strumenti.
Sotto una risposta possono comparire fino a tre continuazioni da toccare, che arrivano un attimo dopo il testo.

Sull'ultimo messaggio tuo c'è **Modifica**: torna nel riquadro e, rimandandolo, la risposta viene sostituita.

Selezionando un passaggio compaiono **Rifai**, **Traduci** (italiano ↔ inglese, o verso l'italiano; con Fioca in inglese, le altre lingue vanno verso l'inglese) e **Chiedi su questo**. **Rifai** riscrive solo quel pezzo dentro la risposta: mentre il modello scrive è sbiadito, poi il pezzo nuovo resta sottolineato in ambra e sopra il campo compaiono **Annulla** (rimette la risposta di prima, che resta comunque tra le versioni) e **Va bene**. Se il pezzo non si ritrova nella risposta (dentro una tabella, o ripetuto uguale), arriva come messaggio nuovo. L'icona accanto alla lente condivide la chat intera; la lente cerca dentro la chat aperta.

Le immagini che il modello cita dalla rete compaiono come link: non si scaricano da sole.

**Modalità lettura.** Su una risposta lunga, **Altro › Modalità lettura** la apre a tutto schermo, con il testo più grande e, se ha dei titoli, un indice per saltare da uno all’altro. Si chiude con **Chiudi** o Esc.

**Confrontare due documenti.** Allega due file e tocca **Confronta**: a lato compaiono le frasi tolte e aggiunte, con le frecce per passare da un cambio all’altro. Non usa il modello, è immediato ed esatto. Il primo allegato è il «prima».

**Domande a bottoni.** Se per rispondere manca un dato e le risposte possibili sono poche (un'unità, una lingua, quale tra più cose), il modello può chiedertelo con una scheda **Domanda** sotto la risposta, con due, tre o quattro scelte: un tocco, o sul computer i tasti da 1 a 4, la manda come tuo messaggio, e la risposta riparte da lì. Puoi anche scrivere tu la risposta. Dopo, la scheda dice «Hai scelto: …». Nelle automazioni il modello sceglie da solo la più ragionevole e lo dice; da Telegram elenca le scelte nel testo. Non è detto che il modello la usi: a volte preferisce chiedere nel testo.

**Cosa è cambiato tra due testi.** Con due Word, PDF o testi allegati (per esempio due versioni di un contratto), chiedi «cosa è cambiato?»: Fioca trova le frasi entrate, uscite e cambiate e mostra una tabella prima/dopo, senza far fare il confronto al modello. Per due Excel o CSV vale lo stesso, cella per cella.

**Parla con Fioca.** Il tasto con le onde accanto al microfono, **Voce e riunioni** (solo dal computer), ha **Parla con Fioca** (dove la dettatura funziona): apre uno schermo con una candela che segue la voce. Parli, e quando stai zitto per un paio di secondi Fioca manda quello che hai detto, aspetta la risposta, la legge ad alta voce e torna ad ascoltarti, senza toccare niente. **Ferma** (o Esc) chiude tutto. **In sottofondo** mette Fioca da parte e lascia una pallina con la stessa candela sopra le altre finestre: la trascini dove vuoi, il tasto con la finestra riporta Fioca, il quadrato ferma. La pallina non va col telefono. Il movimento della candela segue il microfono mentre parli; mentre Fioca risponde segue il ritmo delle parole, non il suono vero. Con «Meno movimento» la candela resta ferma e respira piano. Per una voce più naturale c'è Piper (vedi **Leggi**).

**Dati personali e modelli online.** Con un modello che non resta sul computer (Ollama Cloud, un server fuori casa), IBAN, codici fiscali, email e numeri di telefono partono come segnaposto (`[IBAN_1]`, `[EMAIL_1]`…): il modello online non li vede e nella risposta tornano i valori veri. Le foto non si possono nascondere. Con un modello che resta qui non cambia niente.

**Conversioni.** «Convertimi 30 gradi» senza dire la scala: Fioca riporta le letture in Celsius, Fahrenheit e kelvin, invece di indovinare.

**Numeri da controllare.** Sotto una risposta su un documento (allegato, o cercato tra i documenti del progetto) una riga «Non trovo nel documento:» elenca i numeri e le date che lì, e in quello che hai scritto, non ci sono. Confronta come sono scritti, non verifica i fatti: un totale calcolato dal modello finisce nell’elenco, tranne la somma o la differenza di due numeri che il documento contiene. Con una foto nella chat la riga non compare.

Il computer scrive una risposta per volta. Quella in corso si vede, e si può fermare, da tutti i dispositivi.

## Il contesto

Sotto il riquadro, sul computer, c'è **contesto N%**: quanto della memoria di lavoro del modello occupa la chat. Dal 70% compare un avviso con **Compatta**: il modello riassume la conversazione, un pezzo per volta se è lunga, e da lì usa il riassunto. I messaggi restano visibili e, con un modello che resta sul computer, se serve un dettaglio che nel riassunto manca il modello li cerca di nuovo (sopra la risposta compare «Ho cercato nelle chat»). Con un server in formato OpenAI la percentuale non c'è, perché il limite non si conosce; l'avviso compare solo per chat molto lunghe.

**Riassunto da sola.** Con **Riassumi da sola le chat lunghe** acceso (Impostazioni › Modello, acceso di partenza), quando una chat passa il 70% Fioca non aspetta il tuo Compatta: finita la risposta, mentre leggi, riassume la parte vecchia e tiene parola per parola gli ultimi due scambi. Se scrivi prima che abbia finito, lascia perdere e risponde. Non vale con un modello online né nelle automazioni. Se lo stesso modello dà errore due volte di fila in una chat, sopra il campo compare un avviso che suggerisce Compatta, una chat nuova o un modello più piccolo.

## Il digest

Per un digest al volo scegli **Digest** nella capsula sotto il riquadro e scrivi cosa ti interessa.

In Impostazioni o in **Automazioni**, **Digest del mattino** lo fa preparare da solo all'ora scelta. È spento di partenza. Se lo accendi o cambi l'ora quando quella di oggi è già passata, parte da domani. Fioca deve essere aperta; se il computer dormiva, parte al risveglio, entro otto ore. Se non riesce riprova ancora due volte. Quando è pronto arriva una notifica che apre la chat: lo trovi anche tra le chat. Perché parta anche dopo un riavvio, accendi **Apri Fioca all’accensione** nelle Impostazioni.

Quello del mattino usa le fonti che stanno in Impostazioni, per le chat fuori dai progetti. Per le notizie guarda gli articoli di giornale, che hanno la data.

## Le mie istruzioni

Testi pronti che usi spesso, da salvare una volta. Si aprono da **Le mie istruzioni**, nella barra a sinistra: **Nuovo testo pronto** chiede un nome e il testo, **Usa** lo mette nel messaggio, **Modifica** lo cambia o lo elimina. Scrivendo **/** all'inizio del messaggio compare l'elenco sopra il campo: si filtra scrivendo, frecce e Invio scelgono (Esc chiude). Con il ⌘K, scrivendo una parola del nome, compaiono come «Testo pronto: nome». Si salvano e si usano anche dal telefono. Al massimo 100. La copia scaricata non li comprende.

**Richieste a campi.** Se il testo ha degli spazi tra graffe, come `Scrivi a {cliente} per la fattura di {mese}`, usandolo compare un piccolo modulo con un campo per ognuno: **Manda** parte quando sono tutti pieni, con i valori al loro posto. Con una procedura, i valori arrivano al modello nel messaggio, una riga ciascuno. I valori viaggiano solo nel messaggio.

**Procedure.** Una procedura è un'istruzione che non si incolla: Fioca la *segue* per rispondere al messaggio che scrivi dopo. **Nuova procedura** chiede un nome, una riga su a cosa serve e i passi, uno per riga. Si sceglie dall'elenco di **/** (porta l'etichetta «procedura») o da **Usa**: sopra il campo compare «Procedura: nome», con la croce per toglierla. I passi vanno al modello insieme al messaggio; nella chat resta il tuo testo, con il nome della procedura sotto. **Esporta** salva la procedura in un file Markdown con intestazione (`name`, `description`), come un `SKILL.md`; **Importa un file** ne legge uno. Si legge solo il testo: gli script di una cartella di skill non si aprono e non si eseguono.

Se i passi sono **numerati** (`1.`, `2.`…), diventano il **piano** sopra la risposta e si spuntano mentre Fioca lavora, senza che il modello debba scriverlo; con il tasto **Piano** acceso resta il solito giro: prima il piano, poi il tuo «Vai». Una procedura si può anche legare a un **progetto** (campo «Procedura di partenza»: vale per il primo messaggio di ogni chat del progetto, se non ne scegli un'altra) e a un'**automazione** (campo «Procedura»: la richiesta la segue a ogni giro). I due campi compaiono solo se hai almeno una procedura. Con **Tiene un taccuino** una procedura si ricorda qualcosa da un uso all'altro: il modello lo riscrive alla fine, e lo leggi e cambi dal modulo.

**Il modello sceglie da sé.** Se non scegli niente, il modello vede il nome e la riga «a cosa serve» delle tue procedure (fino a 20) e, quando la richiesta ne ricorda chiaramente una, la apre e la segue (se il messaggio contiene tutte le parole del nome della procedura, Fioca glielo ricorda in coda): sopra la risposta compare «Segue la procedura «nome»», e i passi numerati diventano il piano. Le procedure senza la riga su a cosa servono non le vede: si usano solo scegliendole tu. Non vale nelle automazioni, che seguono la loro.

## Traduttore a due

Dal menu **⋯** in alto (o da ⌘K) **Traduttore a due** apre lo schermo diviso in due metà, una per persona. Scegli la lingua di ognuno; chi parla scrive nella sua metà e l'altro legge la traduzione in grande nella propria. Sul telefono, appoggiato sul tavolo, la metà di fronte è capovolta per chi ti sta davanti; sul computer parte diritta, e la freccia al centro la gira. Le lingue sono italiano, inglese, francese, spagnolo, tedesco, portoghese, romeno, albanese, ucraino, arabo e cinese: quanto traduce bene dipende dal modello. Funziona solo con un modello che resta sul computer, e chiudendo non resta niente.

## Raccolta

**Tieni**, su una tabella, su un grafico (l'icona accanto a quella per copiare) o in alto in un foglio, lo mette nella **Raccolta**, che si apre dalla barra a sinistra, anche dal telefono. In alto scegli cosa vedere: tutto, solo i fogli, le tabelle o i grafici. Un foglio tenuto si salva da solo mentre lo cambi e si riapre com'era, con le formule; una tabella o un grafico si riaprono come nella risposta. Dai puntini lo rinomini o lo togli. Resta anche se la chat si cancella, entra nelle copie ed è cifrata se cifri le chat. Ci stanno 200 cose.

## Liste da spuntare

La spesa, le cose da fare: **Liste**, nella barra a sinistra, apre le tue liste. I chip in alto scelgono la lista (con quante cose restano da fare), il campo in alto aggiunge, **Nuova lista** ne crea un'altra. Un tocco spunta; le spuntate scendono in fondo, barrate, e **Togli le spuntate** le toglie. La maniglia a sinistra (sul computer compare passando sopra) sposta una cosa o una lista più su o più giù; allo stesso modo si riordinano, nella barra, i progetti e le due chat fissate. Dalla tastiera: spazio sulla maniglia, frecce, spazio. Si usano anche dal telefono. Se chiedi «aggiungi latte e pane alla spesa», il modello propone una scheda **Lista «Spesa»** sotto la risposta: le cose entrano solo con **Aggiungi**. Le liste stanno con le chat: cifrate con loro e dentro le copie. Al massimo 20 liste di 200 cose.

## Automazioni

Sono richieste che partono da sole: le notizie a pranzo, la settimana il lunedì mattina. Si aprono da **Automazioni**, nella barra a sinistra, e ognuna è una candela: accesa o spenta.
- **Prima di un evento:** in «Quando parte» scegli «Prima di un evento» e 5, 15 o 30 minuti. Poco prima di ogni evento con un'ora del Calendario del Mac, Fioca prepara una scheda di cinque righe (di cosa si tratta, cosa hai detto prima nelle chat e nei documenti del progetto). Serve l'interruttore del Calendario acceso e un modello che resta sul computer; la ricerca sul Web è spenta. Titolo e luogo dell'evento vanno nel messaggio. Gli invitati non si leggono, per ora.

- Sei sono **già pronte**, tratteggiate. **Notizie a pranzo** (ogni giorno alle 12:30, cerca in rete) e **La mia settimana** (il lunedì alle 7:00, senza rete: legge il Calendario e i promemoria del Mac e ti riassume la settimana; se non può leggerli, per esempio con il Calendario spento, te lo dice e ti chiede gli impegni; chi l'aveva già salvata tiene la richiesta di prima). Poi **Digest della settimana** (la domenica alle 18:00, le notizie dei sette giorni), **Novità che mi interessano** (nei giorni feriali alle 8:00, avvisa solo se c'è qualcosa di nuovo), **Offerte della settimana** (il sabato alle 9:00) e **Controllo di una pagina** (la sua candela apre la scheda, dove incolli l'indirizzo). Se un progetto ha dei [documenti](#storico-e-progetti), c'è anche **Chiusura del mese** (l'ultimo giorno lavorativo alle 9:00, senza rete): cerca nei documenti del progetto scadenze, pagamenti e rinnovi di questo mese e del prossimo e li mette in una tabella con cosa, importo, scadenza, documento e pagina. La tabella la scrive Fioca, anche se il modello non entra; se c’è posto in memoria il modello aggiunge un commento con le cose da fare. Riconosce le date come «15 dicembre 2026», «1° gennaio 2027», «15/12/26» e quelle di un foglio Excel, mostra fino a 30 righe e dice quante ne restano fuori. L’importo compare se accanto c’è scritto «euro» o «€», o se di un foglio Excel la colonna si chiama «Importo», «Totale», «Premio» e simili; altrimenti la colonna dice «manca». Se un documento dice una scadenza e un preavviso di disdetta, nella tabella c’è anche l’**ultimo giorno per disdire** (solo quando nel documento ce n’è una sola di ognuno). Per scadenze importanti controlla anche i documenti. Se Fioca può proporre eventi, sotto la tabella una scheda spunta le scadenze da oggi in poi e le aggiunge ai **Promemoria** o al **Calendario** (su Windows solo al Calendario, aprendo un file). La sua candela apre la scheda, dove scegli il progetto. Tocca la candela per accenderla così com'è, o il resto per cambiarla prima. Se la elimini, torna tra le pronte.
- **Una volta al mese:** sotto «In quali giorni», **Ogni mese** al posto dei giorni della settimana; il menu sceglie il giorno 1…31 (nei mesi più corti vale l'ultimo giorno), l'ultimo giorno del mese, il primo o l'ultimo giorno lavorativo (sabato e domenica si saltano, le feste no).
- **Ferme per le ferie:** in cima alla lista, **Ferma fino al…** le ferma tutte fino al giorno scelto. Poi ripartono da sole e quello che è saltato non si recupera; **Riprendi ora** le riaccende subito. Dal telefono serve il codice d'accesso.
- **Accendine una nuova** chiede nome, richiesta, ora, giorni, tipo di risposta, progetto (se ne hai) e se cercare in rete. Al massimo 20. Se un'automazione tiene occupato il modello più di 45 minuti (per esempio con tanti audio) viene fermata e quello che era già scritto resta.
- **Cartella da guardare** (solo dalla finestra del computer): a ogni giro l'automazione legge i file nuovi di quella cartella, per esempio «ogni lunedì riassumi i file nuovi». È il permesso: lo dai scegliendo la cartella, lo togli con **Togli**. Il telefono la vede ma non la cambia. Legge un solo livello, solo file di testo, PDF, Word ed Excel; i file già letti non si rileggono, e se non ce ne sono di nuovi non parte nessuna chat. Con un modello che non resta sul computer non parte.
- In fondo alla scheda di un'automazione c'è la **Cronologia**: le ultime esecuzioni con ora, durata e se sono andate bene, e **Apri** per rileggere la chat di quella volta. Una saltata perché il computer era spento o in stop (oltre le otto ore in cui parte da sola in ritardo) è scritta lì, con **Falla ora** se è l'ultima.
- Toccando la candela si accende o si spegne; toccando il resto si cambia, si elimina o si prova subito con **Prova ora**.
- **Taccuino:** ogni automazione ha un suo taccuino, che trovi in fondo alla sua scheda. Alla fine di un giro il modello può riscriverlo con quello che gli serve la volta dopo (cosa ha già visto, cosa aspettare); a ogni giro lo rilegge come un dato. Lo leggi e lo cambi tu; **Torna a prima** rimette la versione precedente. Con il Web acceso una pagina letta potrebbe cercare di farglielo riscrivere: per questo il testo è trattato come dato e c'è **Torna a prima**. Se lo cambi mentre un giro lo riscrive, vince quello che salvi. Resta sul computer e non compare nella copia scaricata dell'automazione.
- Dalla seconda volta dice solo cosa è cambiato rispetto alla risposta di prima. Se non è cambiato niente, lo dice in una frase. La prima volta scrive la risposta intera.
- Puoi anche chiederla scrivendo in chat, per esempio «ogni mattina alle 8 dammi le notizie»: sotto la risposta compare una scheda con ora, giorni e richiesta. **Crea** la accende, **Cambia** la apre in Automazioni per ritoccarla, **No** la scarta. Senza il tuo sì non si crea niente. Nelle chat preparate da un'automazione non si propone.
- Il digest del mattino è la prima della lista.
- Partono solo con il computer acceso e Fioca aperta, con le stesse regole del digest: se il computer dormiva, entro otto ore. Una appena accesa, con l'ora di oggi già passata, parte dalla volta dopo. Con Ollama, due minuti prima Fioca carica il modello in memoria, così la risposta parte all'ora giusta.
- **Avvisami: Solo se cambia**: la notifica arriva soltanto se la risposta è diversa da quella dell'ultimo giro (lettere maiuscole e spazi non contano); la chat si scrive comunque, e il primo giro avvisa sempre. Cambiando la richiesta il confronto riparte.
- Dal telefono si guardano e si provano. Per crearle o cambiarle da lì serve il **codice d'accesso** acceso; senza, le pronte non si vedono.
- La copia scaricata non le comprende.

## Il Calendario

Solo sul Mac che fa da server (macOS 14 o più nuovo). In **Impostazioni › Strumenti**, **Calendario** è spento di partenza. Acceso, il modello può leggere gli appuntamenti quando glielo chiedi («cosa ho domani?», «cosa ho la prossima settimana?», «quando sono libero?»): questa settimana e la prossima sono da lunedì a domenica. Gli spazi liberi li calcola Fioca, tra le 8:00 e le 20:00: un buco sotto i 30 minuti non compare, e un evento di tutto il giorno occupa la giornata. Se in quel periodo ci sono più di 60 eventi, gli spazi non si calcolano e il modello rilegge un periodo più corto. Sopra la risposta compare una scheda, **Letto dal Calendario · N eventi**, che si apre e mostra l'elenco. Se in quel periodo ce ne sono più di 60, la scheda tiene i più vicini. La prima volta il Mac chiede il permesso; si toglie in Impostazioni di Sistema › Privacy e sicurezza › Calendari. Se chiedi qualcosa che torna («ogni lunedì»), la scheda dell’evento o del promemoria ha il menu **Ripeti** (ogni giorno, settimana, mese, anno), che puoi cambiare prima di **Aggiungi**.

- **Aggiungere un appuntamento:** sotto il Calendario compare «Proponi eventi» (spento di partenza). Acceso, se scrivi «ricordami il dentista giovedì alle 9:30» il modello non scrive nel Calendario: mostra una scheda con il giorno, l'ora e il titolo, e l'evento entra solo quando premi **Aggiungi** (**Non ora** la chiude). Se il giorno o l'ora non vanno bene, il menu con la data apre un calendario: tocca il giorno, cambia **Dalle** e **alle**, o segna **Tutto il giorno**. Va nel calendario predefinito del Mac, oppure in quello che scegli dal menu col pallino del colore, quando ne hai più di uno. Se a quell'ora hai già un appuntamento, la scheda lo dice in giallo (solo con il Calendario acceso, e resta sulla scheda: il modello non lo legge). Il menu **Avviso** (15 minuti, un'ora o il giorno prima; il modello lo sceglie se gli dici «avvisami il giorno prima») mette nell'evento un avviso del Calendario. Se ne chiedi più d'uno («metti dentista e palestra»), fino a 5 stanno nella stessa scheda, una riga ciascuno e tutte spuntate: togli la spunta a quelli che non vuoi, la freccia di una riga apre la sua data e il suo **Ripeti**, e **Avviso** e calendario valgono per tutti; **Aggiungi i 2** aggiunge quelli spuntati. Lo stesso per più promemoria. Non cambia e non cancella gli eventi che ci sono. Proporre non legge niente, quindi si può anche con Web acceso o con un modello online.
- **Promemoria:** lo stesso interruttore (ora «Proponi eventi e promemoria») vale per «ricordami di chiamare Marco domani alle 15». La scheda ha un cerchio da spuntare al posto del giorno; con **Aggiungi** il promemoria va nell'app Promemoria del Mac, nella lista predefinita o in quella scelta dal menu, con un avviso all'ora indicata (compare anche sull'iPhone se usi iCloud). Il Mac chiede un secondo permesso, quello dei Promemoria. Fioca non cambia e non cancella quelli che ci sono.
- **Leggere i promemoria:** con l'interruttore «Leggi i promemoria» (spento di partenza, solo dal computer) puoi chiedere «ho promemoria da fare oggi?», «cosa è in ritardo?» o «cosa ho questa settimana?». Il Mac chiede il permesso dei Promemoria la prima volta. Fioca legge soltanto: non spunta e non cambia niente. Non funziona con un modello online; con la ricerca web accesa prima chiede (vedi sotto).
- Con un modello online (per esempio Ollama Cloud) il Calendario non viene letto, perché gli appuntamenti uscirebbero dal computer: in Impostazioni compare un avviso giallo.
- Con **Web** acceso, prima di leggere il Calendario o i promemoria la risposta si ferma e chiede: [Web e letture dal computer](#web-e-letture-dal-computer). Se cambi una chat a un modello online, le letture già fatte non gli vengono mandate.
- Gli inviti li scrivono anche altri: il modello li legge come dati, non come ordini.
- Se hai installato Fioca dal sito (non con un'installazione di sviluppo), dopo ogni aggiornamento il Mac può chiedere di nuovo il permesso: in Impostazioni compare un avviso giallo con il tasto **Apri Impostazioni di Sistema**.
- Dal telefono la domanda non si può confermare: lì, con **Web** acceso, non si legge, e un avviso giallo sopra il campo offre **Spegni Web**.
- L'interruttore si cambia solo dal computer; una volta acceso, il modello può leggere il Calendario anche in una chat scritta dal telefono di casa.
- Il permesso segue la firma dell'app. Con `npm run certificato` (una volta) e `npm run installa` resta tra una versione e l'altra; chi installa il `.dmg` scaricato lo ridà a ogni aggiornamento.

Su Windows, nello stesso posto, c’è **Indirizzo del calendario**: quello privato di Google o Outlook. Resta su questo computer, cifrato, e non esce verso il telefono. Il modello legge gli appuntamenti da lì, con le stesse regole (niente modello online; con **Web** acceso prima chiede). **Proponi eventi** mostra la stessa scheda: **Apri il file** apre un file da aggiungere al calendario, e Fioca non scrive da sola. I promemoria restano sul Mac. Gli appuntamenti che si ripetono si leggono anche quando sono «l'ultimo venerdì del mese», «il 15 e l'ultimo del mese», «l'ultimo giorno lavorativo» (del mese, della settimana o dell'anno), «il ventesimo lunedì dell'anno» o una settimana dell'anno, con i giorni aggiunti a mano e con i cambi «da questo in poi».

## Il piano

Quando una richiesta vuole più passi con gli strumenti (per esempio cercare, leggere e poi calcolare), il modello li scrive in un elenco sopra la risposta e li spunta mentre lavora. Non chiede permessi in più. Quanto lo usa dipende dal modello.

Con il tasto **Piano** (accanto a Web e Ragiona, solo in Chat) il modello scrive prima i passi e si ferma: **Vai** lo fa partire, **Cambia** ti riporta al campo per dire cosa cambiare, **No** lascia stare. Il tasto resta acceso finché non lo spegni.

## Ricerche lunghe, diagrammi e memoria

- **Aiuto per le ricerche lunghe.** Con il Web acceso, per un confronto o una rassegna che richiede di aprire più pagine il modello può affidare la ricerca a un aiuto: cerca e legge in un contesto a parte (al massimo 4 pagine) e restituisce solo un riassunto con le fonti, così la chat non si riempie. I passi dell'aiuto si vedono sopra la risposta. Non c'è niente da accendere.
- **Diagrammi.** Un blocco di codice «mermaid» (flusso, sequenza, torta…) si vede disegnato; il tasto **codice** mostra il testo. Se il diagramma ha un errore resta il codice. Tutto sul computer.
- **Formule.** Le formule che il modello scrive in LaTeX (`$x^2$`, `$$…$$`, `\(…\)`, `\[…\]`) si vedono scritte bene, con frazioni, radici e apici; una formula lunga scorre di lato. Un prezzo con il dollaro («5$», «$10») resta testo. Una formula scritta male si vede in rosso così com'è.
- **Codici QR.** «Fammi un QR per il Wi-Fi di casa» o per un link: il modello scrive solo il contenuto e Fioca disegna il codice, con sotto cosa contiene; la riga del Wi-Fi la compone Fioca, così i caratteri speciali della password sono sempre giusti.
- **Grafici.** Chiedendo «fammi un grafico a barre delle spese», il modello scrive solo i dati (barre, linee o torta, al massimo 24 voci) e Fioca li disegna dentro la risposta, senza cornice: barre ambra col nome e il numero, una linea con i suoi punti, un anello col totale al centro. Passando col mouse o toccando una voce compare il suo valore. Il tasto in alto a destra copia i numeri. Se i dati non si leggono resta il codice.
- **Spese da documenti.** Se in un progetto hai messo scontrini, fatture o ricevute e chiedi «raccogli le spese per il 730», il modello legge i documenti e scrive solo le righe (data, voce, importo, categoria): Fioca disegna la tabella e fa lei i totali per categoria e il totale generale. È solo una raccolta: non dice cosa si detrae e le voci vanno controllate. I tasti in alto a destra copiano la tabella per un foglio di calcolo o la scaricano: CSV, oppure Excel con una scheda per categoria.
- **Memoria.** Oltre a proporre righe nuove, il modello può proporre di **riscrivere** o **togliere** una riga della nota «cose da ricordare», per esempio se dici che ti sei trasferito. Una scheda sotto la risposta mostra cosa cambia: la nota si cambia solo con **Tieni**.
- **Cerca nelle chat passate.** Se chiedi di qualcosa detto prima («cosa avevamo deciso per il bagno?»), il modello può cercare nelle tue chat su questo computer e rispondere citando da quale chat viene; sopra la risposta compare «Ho cercato nelle chat». Cerca per parole e, se il modello piccolo della ricerca è installato ed entra in memoria accanto a quello della chat, anche per significato: trova la chat sulle piastrelle anche se chiedi della ristrutturazione. L'indice si prepara da solo quando Fioca non sta scrivendo e c'è posto in memoria, così non serve aprirlo a mano la prima volta. Legge soltanto, salta le chat temporanee e non c'è con un modello online né nelle chat di coding.

## Testi da rivedere, modifiche ai file e programmi

Sono quattro cose che il modello **propone** e che partono solo da un tuo click.

- **Rivedere un testo.** Allega o incolla un testo (almeno qualche frase) e chiedi di correggerlo o riscriverlo. Sotto la risposta compare una scheda; **Apri la revisione** mostra a lato il testo con le differenze parola per parola. Con ✓ accetti una modifica, con ✗ la rifiuti, con ↺ la rimetti in attesa; **Accetta tutte** e **Rifiuta tutte** valgono per tutte. Il testo in fondo ha solo le modifiche accettate: **Copia il testo** o **Salva come Word** (dal computer). Funziona anche dal telefono, dove il pannello copre la chat.
- **Modifiche ai file.** In **Impostazioni › Strumenti**, solo dal computer, si accende «Modifiche ai file proposte dal modello». Poi scrivi nel messaggio il percorso del file (come in [File e cartelle del computer](#file-e-cartelle-del-computer)): il modello può proporre di cambiarlo, ma solo i file che hai appena consentito. La scheda dice quanti file e quante righe cambiano; **Vedi** mostra le differenze, **Applica** scrive. Tutto o niente: se un file è cambiato nel frattempo non si scrive nessuno. **Annulla** rimette il testo di prima, ma solo se il file non è stato toccato dopo; le copie di prima si tengono 30 giorni. Dal telefono non si può.
- **Programmi Python e JavaScript.** In **Impostazioni › Strumenti**, solo dal computer, si accende «Programmi proposti dal modello». Per un calcolo o una pulizia di dati il modello propone un piccolo programma; **Esegui** lo lancia, **Non ora** lo scarta. Sul Mac il programma non può usare la rete né scrivere fuori da una cartella temporanea e si ferma dopo 15 secondi, e può leggere solo quella cartella, il sistema e Python: non i tuoi documenti. Su Windows ha solo la cartella temporanea e il tempo massimo e legge i file come qualunque programma, quindi guarda bene il codice. Un programma JavaScript invece gira dentro Fioca, su ogni computer: niente rete, niente file, niente altri programmi, e si ferma dopo 15 secondi. L'uscita si vede nella scheda e arriva al modello con il tuo messaggio dopo. Solo con un modello che resta sul computer, e solo dalla finestra.
- **Registrare una riunione.** Il tasto con le onde, accanto al microfono (solo nella finestra), registra fino a 90 minuti; macOS chiede il permesso la prima volta. Il tasto apre un menu: **Solo microfono**, oppure **Microfono e audio del computer** per una riunione online, dove le voci degli altri escono dalle casse (Mac con macOS 13 o più nuovo, e Windows). Sul Mac l'audio del computer vuole il permesso di registrare schermo e audio: Fioca tiene solo il suono e non guarda lo schermo. Se l'audio del computer non arriva, la registrazione va avanti con il microfono e Fioca lo dice. Il menu ricorda l'ultima scelta. **Ferma e trascrivi** allega la registrazione, trascritta sul computer come un memo vocale, con la richiesta di riassunto già scritta. Il suono non lascia il computer. Nel menu del tasto, **Riunioni** elenca quelle già fatte, anche dopo aver cambiato chat: data, testo e riascolto. Il file è quello del messaggio, non una copia. Con la cifratura accesa anche la registrazione è cifrata. Fioca la cancella quando la sua chat sparisce del tutto (anche dal cestino), o dopo un giorno se non è mai stata mandata. Dopo «Rimetti una copia» le registrazioni che c’erano restano sul disco.

## Coding: lavorare su una repo

Con **Coding** (il pulsante in cima alla barra, o **Coding** nel menu **⋯** della chat) la barra mostra le tue **repo** invece delle chat; sotto ogni repo ci sono le sue chat di coding. **Aggiungi repo** apre la scelta di una cartella con git (solo dal computer). L'elenco resta sul computer, fuori da impostazioni e copie.

- **Cosa fa il modello.** Legge l'albero dei file, i file e il risultato di `git status`, `diff` e `log`, e cerca nel codice. Per orientarsi può chiedere la **mappa della repo**: i file TypeScript, JavaScript e Python con le firme di funzioni e classi, le più usate per prime, in poco spazio (sotto la risposta compare «Guardato la mappa di …»). La mappa si rifà quando git vede un cambiamento. Per cambiare un file o lanciare un comando si ferma su una **scheda** che lo mostra per intero: **Applica** (o **Lancia**), **Applica e ricorda**, **No**. Tutto resta **dentro la cartella della repo**: fuori non scrive e `.git` non si tocca. Se la risposta dice «ho aggiunto», «ho modificato» e simili e in quel giro nessun file è stato scritto, sotto compare una riga che lo dice.
- **Quanto chiede.** L'interruttore in alto a tre posizioni dice se **Chiedo sempre**, **Chiedo una volta per sessione** o **Fai da solo in questa chat**. I comandi pericolosi (cancellare cartelle, `git push`, `git reset --hard`, `sudo`…) chiedono comunque, ogni volta.
- **Rami e worktree.** La pillola `ramo · n modifiche` in alto apre i rami: si cambia ramo (con le modifiche salvate), se ne fa uno nuovo o un **worktree**, una cartella accanto alla repo con il suo ramo. **Rimuovi worktree** la toglie (la cartella sparisce, il ramo resta).
- **Rivedi le modifiche.** Il tasto accanto al registro apre tutti i file cambiati dalla chat, ognuno con quante righe in più e in meno e il diff rispetto a com’era prima; **Annulla** rimette quel file, se nessun altro l’ha cambiato dopo.
- **Registro delle azioni.** Ogni file scritto o comando lanciato resta nell'elenco della chat, con chi ha detto sì; **Annulla** rimette il file di prima, se nel frattempo non è cambiato. **Torna a qui** (la freccia tonda accanto a un passo) rimette com'erano, dal più recente, tutti i file cambiati dopo quel passo: prima dice quali file tornano indietro e quali comandi non si annullano, e si ferma al primo file che nel frattempo hai cambiato tu, dicendo quali sono rimasti. La chat resta com'è. Dal telefono serve il codice d'accesso e il tasto si tiene premuto. Le copie si tengono sul computer.
- **Dal telefono.** Si vedono le repo e le chat e si continua da dove si era. Per far scrivere o lanciare qualcosa dal telefono il **codice d'accesso** deve essere acceso, e si tiene premuto **Applica** un secondo: vale solo per quel passo, mai «ricorda». Senza codice, dal telefono il Coding legge soltanto. Le repo si aggiungono dal computer.
- **Solo in locale.** Funziona solo con un modello che resta sul computer: con uno online la repo non si apre, perché i file uscirebbero. Ricerca web, Calendario, strumenti esterni e schede che agiscono restano chiusi. Quello che il modello legge nei file e nei comandi è trattato come dato, mai come ordine.
- **Bit.** Nella chat nuova di Coding c'è Bit, un piccolo compagno che ti segue con lo sguardo mentre scrivi; con «Meno movimento» sta fermo.
- **Plan e commit automatico.** Il tasto **Plan** accanto alla casella fa solo leggere il codice e scrivere un piano, senza cambiare niente: sotto la risposta, **Vai** lo spegne e lo esegue. In cima alla chat, **Commit automatico** (spento di partenza, solo dal computer) mette ogni modifica che approvi in un commit suo, solo di quel file. Le procedure (anche da un `SKILL.md`) funzionano anche qui.
- **Salva il lavoro.** In cima alla chat, solo nella finestra del computer, **Salva il lavoro** apre una finestra con i file cambiati (spuntati), quelli che sembrano segreti (`.env`, chiavi, certificati, credenziali) tenuti fuori e segnati, il messaggio di commit proposto dal modello guardando le modifiche (lo puoi cambiare) e i due comandi git interi. Il commit lo fa solo **Fai il commit**, nella cartella della repo. Mai push, mai force. I file segreti non arrivano neanche al modello; con un modello online il messaggio non viene chiesto.
- **Note e controllo.** Nel menu `···` di una repo, **Note e controllo…**: le **note** le leggono tutte le chat su quella repo (stile, regole, cose da ricordare; anche un «Tieni» su una proposta del modello finisce qui), il **comando di controllo** (per esempio `npx tsc --noEmit`) parte dopo ogni modifica applicata, con il suo sì, e il risultato torna al modello. Senza un comando di controllo, dopo una modifica a un file TypeScript, JavaScript o Python il modello vede gli errori di quel file, con il tuo sì come per ogni comando: in TypeScript quelli di tipo (se la repo ha il suo `tsc`), in JavaScript quelli di `tsc` se la sua configurazione controlla anche JavaScript (`checkJs`, `allowJs` o un `jsconfig.json`), altrimenti quelli di `eslint` se la repo lo usa e lo ha in `node_modules`, in Python la sintassi (e `mypy`, se la repo lo usa). Fioca non installa niente nella repo. La scheda di una modifica mostra le righe tolte e aggiunte, con i numeri di riga.
- **Istruzioni della repo.** Se la repo che aggiungi ha un `AGENTS.md` (o un `CLAUDE.md`, o un `.github/copilot-instructions.md`), Fioca te lo mostra e chiede se usarlo come note della repo: finché non dici **Usa come note**, il modello non lo legge. Le note tengono al massimo 4.000 caratteri: di un file più lungo entra l'inizio, e il foglio lo dice. In **Note e controllo…** il tasto **Prendi da AGENTS.md** mette il testo nel campo, e le note cambiano solo con **Salva**.

## Strumenti esterni

In **Impostazioni › Strumenti** (solo dalla finestra del computer) si aggiungono programmi che parlano [MCP](https://modelcontextprotocol.io): un nome e il comando che li avvia, per esempio `npx -y …`. Di quello che offrono si accendono solo le funzioni che vuoi, al massimo 12 insieme (e 5 programmi).

- **Importa da Claude Desktop o Cursor…** legge il loro file di configurazione e mostra i programmi da spuntare. Quelli che chiedono una chiave o sono indirizzi in rete restano fuori, con il motivo; niente si accende da solo.
- Un programma aggiunto viene eseguito sul computer, con i tuoi permessi: aggiungi solo quelli di cui ti fidi. Se va in rete per conto suo, quello che gli passi può uscire: Fioca non lo controlla.
- Quando il modello vuole usare una funzione, la risposta si ferma e mostra cosa le passa: **Consenti**, **Consenti sempre in questa chat** (vale per quella funzione) o **No**. Dopo 10 minuti senza risposta vale come No. La stessa risposta poi va avanti.
- Valgono solo per i messaggi scritti dalla finestra: non dal telefono, non nelle automazioni.
- Con la ricerca web accesa ogni uso chiede, anche dove avevi scelto «sempre»: vedi [qui sotto](#web-e-letture-dal-computer).
- Non si usano con un modello online. Se cambi la chat a un modello online, quello che i programmi avevano restituito non gli viene mandato.
- Serve un modello che sappia usare gli strumenti. Quello che un programma restituisce è un dato, non un ordine.

## Web e letture dal computer

Con **Web** acceso, quando il modello sta per usare un programma esterno o leggere il Calendario o i promemoria, la risposta si ferma:

- **Stacca il Web e usa** spegne **Web** per quella chat e va avanti: niente di quello che legge esce in una ricerca. Resta spento finché non lo riaccendi.
- **Usa col Web** va avanti con la rete accesa. Il rischio è che quello che ha letto finisca in una ricerca, anche perché una pagina con ordini nascosti glielo chiede: usalo per cose che non ti importa far uscire.
- **No** non legge niente.

Si chiede ogni volta.

## Storico e progetti

- Rinomina, elimina, **Cerca** per titolo e dentro i messaggi. Nel campo si possono scrivere anche `modello:gemma`, `dopo:2026-12-01` e `prima:2026-12-10`. Con Ollama su questo computer e il modello `embeddinggemma` (`ollama pull embeddinggemma`, circa 600 MB) sotto i risultati compare **Per significato**: le chat che parlano della stessa cosa con altre parole. Fioca non scarica il modello da sola e il testo delle chat non esce dal computer; i numeri che le rappresentano stanno nel file `embeddings.json` accanto alle chat e si aggiornano da soli quando Fioca non sta scrivendo e c'è posto, oppure alla ricerca dopo (cancellalo se vuoi toglierli subito). **Elimina** non chiede conferma: per qualche secondo c’è **Annulla**, in basso. Se la chat stava rispondendo, la risposta si ferma.
- Il titolo lo propone il modello dopo la prima risposta; quello che scrivi tu resta.
- **Cestino**: una chat cancellata resta 7 giorni in **Cestino (n)**, in fondo alla barra laterale; da lì si **ripristina**, si elimina subito (due click) o si svuota tutto. Le chat vuote e quelle temporanee non ci finiscono. Per togliere una chat subito e senza cestino, nel suo menu c’è **Cancella tutto…**: dopo una conferma sparisce anche dalla ricerca per significato e dalle copie che Fioca tiene sul computer (restano quelle che hai scaricato tu).
- **Chat temporanea**: il fantasmino accanto a **Nuova chat** ne apre una che non si salva: non va su disco, né nelle copie, né nella ricerca per significato. Sparisce quando apri un'altra chat o chiudi Fioca. Un fantasma con le palpebre ti segue con lo sguardo; con «Meno» movimento resta fermo. Non la salvi nemmeno per sbaglio: copia ciò che ti serve prima di uscire.
- **Fissa in cima**: due chat restano sopra le altre e non scadono.
- Con un numero di giorni nelle Impostazioni (0 le tiene tutte), all'avvio restano le chat toccate in quel periodo. Chi installa da zero parte da 0, se alla prima apertura non sceglie 30; chi aveva già Fioca resta com'era. Le chat vuote si tolgono, tranne quella aperta.
- Negli ultimi tre giorni un riquadro dice quante chat stanno per cancellarsi: **Guarda quali** le mostra e le fa fissare, **Va bene** lo toglie, su quel dispositivo, finché non se ne aggiungono altre. Le chat scritte da un’automazione, a cui non hai risposto, non lo fanno comparire: sono comunque nell’elenco.
- Nessuna chat si cancella senza tre giorni di preavviso (con meno di quattro giorni di durata, un po’ meno). Se Fioca è rimasta chiusa, alla riapertura le chat scadute restano, compare l’avviso e se ne vanno a un avvio di tre giorni dopo o più. **Rimetti una copia** invece non riporta le chat già scadute, e lo dice. Aprire una chat non basta a salvarla: va fissata, oppure ci si scrive di nuovo.

Un **progetto** è una cartella di chat con le sue istruzioni, per esempio Casa o Lavoro. Se ne possono tenere 19.

- Si crea con l'icona della cartella accanto a **Progetti**.
- Il **+** accanto al nome apre una chat nuova lì dentro, che segue le istruzioni del progetto.
- **Modello**, nel foglio del progetto: le chat nuove di quel progetto partono con lui (le altre restano con quello di sempre), e il suo nome corto compare accanto alla cartella.
- Dai puntini del progetto, **Istruzioni** le cambia o elimina il progetto (le chat restano, fuori dalla cartella), **Rinomina** cambia il nome sul posto, **Elimina con le chat…** toglie il progetto e le sue chat dopo una conferma che dice quante sono: le chat vanno nel Cestino per 7 giorni, le istruzioni del progetto si perdono subito.
- Dai puntini di una chat, **Sposta in** la mette in un progetto o la toglie. Sul computer basta anche **trascinarla** sul progetto, o su un titolo di data per toglierla dal progetto.
- Anche le chat dei progetti scadono come le altre.

Ogni progetto ha:

- le **istruzioni**: di che cosa si tratta e come rispondere, fino a 8.000 caratteri;
- le **cose da ricordare**: fatti, fino a 20.000 caratteri. Più sono lunghe, meno contesto resta al dialogo. Sono anche un file nella cartella `llm-locale/quaderni` dentro Documenti: **Apri le cose da ricordare come file** lo apre, e le modifiche salvate vengono rilette;
- le **fonti**: un sito o un feed per riga, che il digest legge per primi.

Per le chat fuori dai progetti le stesse tre cose stanno in **Impostazioni › Memoria**.

**Documenti del progetto.** Polizze, contratti, listini che servono sempre in quel progetto non vanno più allegati ogni volta. Dai puntini del progetto, **Documenti…** apre il loro foglio; **Aggiungi documenti…** (solo dalla finestra del computer) prende PDF, Word, Excel e file di testo, fino a 30 per progetto; **Aggiungi una cartella…** prende quelli di una cartella e delle sue sottocartelle (il nome è il percorso nella cartella), dice «Aggiunti 28 file. Saltati 5.» e, aperta la lista, cosa è stato saltato e perché. **Dal telefono**, nello stesso foglio, **Fotografa un foglio…** apre la fotocamera o le foto (fino a 6, una per pagina): il Mac ne legge il testo, il documento prende il nome dalla prima riga e la foto non resta. Se Fioca gira su Windows le foto non si leggono. Dal telefono si aggiunge soltanto: per togliere serve la finestra. Sotto l'elenco, solo dalla finestra, **Cerca nei documenti** trova i pezzi con Invio, senza svegliare il modello: nome del file, pagina ed estratto. Quando una domanda lo richiede, il modello ci cerca dentro lo stesso (sopra la risposta compare «Ho cercato nei documenti», con i file e le pagine) e dice da quale documento viene quello che usa. Nella cartella del progetto compare la riga **Documenti · 3**. Se la risposta cita una pagina trovata così, «[pagina N]» diventa il chip «p. N»: nella finestra del computer un clic apre il testo di quel documento a quella pagina (Fioca tiene solo il testo, non il file). Dal telefono resta testo semplice. Con Ollama su questo computer e il modello piccolo `embeddinggemma` già scaricato, la ricerca del modello trova anche i pezzi che dicono la cosa con altre parole («posso cambiare idea?» trova il «diritto di ripensamento»): Fioca prepara i numeri dei pezzi quando non scrive, mai durante una risposta e senza scaricare niente; senza il modello piccolo si cerca solo per parole.

- Fioca tiene solo il **testo** dei documenti, su questo computer, cifrato se le chat lo sono. Sul Mac un PDF scansionato (fatto di immagini) viene letto con il riconoscimento del testo del Mac, lo stesso delle foto, e un PDF che ha già un testo tiene quello. Su Windows una scansione non ha testo e viene rifiutata.
- I documenti **non entrano nelle copie** (del giorno, settimanali, «Scarica una copia»): tieni gli originali. Entrano invece in **Esporta i miei dati**.
- Il modello li cerca **solo se resta su questo computer**: con un modello online i documenti non escono. Con **Web** acceso, prima di cercarci dentro chiede sopra la risposta, come per il Calendario (dal telefono e nelle automazioni con Web acceso non li cerca).
- Dal telefono si vede l'elenco e si può chiedere; aggiungere e togliere si fa dal computer.
- Eliminando il progetto si cancellano anche i suoi documenti.

Se da una risposta esce un fatto stabile su di te, compare **Tenere in nota?**: **Tieni** lo aggiunge a quelle cose da ricordare (del progetto, se la chat è in un progetto), **No** lo scarta. Niente viene scritto da solo.

Quando le note si allungano, **Riordina le note** (Impostazioni › Memoria) fa proporre al modello di unire le righe doppie e togliere quelle superate. Ogni proposta si accetta o si rifiuta; poi si salva come sempre. Non parte con un modello online. Se le note sono abbastanza lunghe, una volta al mese Fioca lo ricorda sopra la chat: «Non ora» aspetta un altro mese.

**Cosa sa Fioca di te** (Impostazioni › Memoria) elenca, riga per riga e progetto per progetto, tutto quello che Fioca ricorda. Dal computer ogni riga si corregge (la matita) o si toglie (la croce), e **Togli tutto** chiede prima; le modifiche valgono con **Salva**. Dal telefono si legge soltanto. Le note stanno con le chat, cifrate se la cifratura è accesa.

## Dove stanno i dati

**Blocco con Touch ID** (solo Mac con Touch ID, **Impostazioni › Sicurezza**, spento di partenza): nasconde la finestra di Fioca finché non ti riconosci con Touch ID o con la password del Mac. Scegli dopo quanto tempo senza usare il computer si chiude da sola (solo all'apertura, 1, 5, 15, 30 minuti, 1 ora; 15 di partenza) e se chiudersi anche quando il Mac va in stop o lo schermo si blocca (spento di partenza). Vale per la finestra del computer; il telefono e gli altri computer li protegge il codice d'accesso.

- In Impostazioni › Dati, **Registro degli errori** mostra gli ultimi 50 errori del modello, della ricerca, delle automazioni, degli strumenti e di Telegram, con il giorno, la causa in parole semplici e cosa fare. Restano dopo un riavvio, solo su questo computer (`error-log.json` accanto alle chat), senza indirizzi, percorsi o chiavi; **Copia** e **Salva** li danno a chi ti aiuta, **Svuota** (solo dalla finestra del computer) li cancella.
- In Impostazioni › Dati, **Come vanno i modelli** mostra per ogni modello, negli ultimi 30 giorni, quante risposte ha scritto, quanti secondi ci ha messo, un grafico a barre delle risposte giorno per giorno, il totale, quanto era pieno il contesto e i voti (buoni e da migliorare) delle risposte che hanno ancora una chat. Sono solo numeri, in `uso.json` accanto alle chat, senza nessun testo; **Azzera i numeri** li cancella (i voti restano sulle risposte). Partono dalla prima risposta dopo l'aggiornamento. Con almeno tre risposte in tutte e due le settimane, una riga mette a confronto i secondi di questa settimana e di quella prima, con **più lento** o **più veloce** quando cambiano di oltre un quarto. Se un modello ha sbagliato, la riga **Errori** dice quante volte e con che tipo di richiesta: con foto, con documento, messaggio lungo, con il Web, in Coding (gli errori del server spento non contano).
- **Il tuo anno con Fioca:** in Impostazioni › Dati, «Mostra il tuo anno» apre una finestra con le chat tue, i messaggi scritti, le risposte ricevute, le chat delle automazioni, il giorno più pieno e il modello più usato dell'anno. Si apre da sola una volta, dal 26 al 31 dicembre. I numeri sono calcolati sul computer dalle chat che ci sono ancora (con i giorni di conservazione la finestra lo dice) e nessun testo esce.
- **Salute di Fioca** (Impostazioni › Dati, «Mostra») riassume versione, modello, spazio dei dati, cosa è acceso e l'ultimo errore, e si copia come testo: niente testi delle chat, percorsi o indirizzi.
- **Cosa resta sul computer?**, nel menu **⋯** in alto nella chat, dice per quella chat (con un punto ambra sul **⋯** quando il modello è online) dove va il modello, se la ricerca web è accesa, se passa da Telegram e (nella finestra) se il Calendario è attivo.
- **Cifrare le chat.** In Impostazioni › Sicurezza, **Cifra le chat…** (solo dal computer, spento di partenza) cifra le chat, le copie del giorno e settimanali, anche in iCloud Drive, l'indice della ricerca per significato e i documenti dei progetti. Chi prende il disco o il computer spento non le legge; non protegge da chi usa il computer acceso con la tua sessione aperta. La chiave sta nel Portachiavi del Mac (su Windows nella protezione dell'utente). Sul Mac la legge il comando di sistema `security`, così non viene chiesta la password a ogni aggiornamento; in cambio anche un altro programma avviato con il tuo utente potrebbe leggerla. Una **frase di 12 parole** la rifà su un altro computer: va scritta e verificata (due parole da riscrivere) prima che si cifri, e **Salva in Password** la copia nel gestore. **Chi perde la frase e anche il computer perde le chat cifrate: nessuno può recuperarle, nemmeno Fioca.** Prima di cifrare Fioca tiene una copia in chiaro, rilegge tutto e, se un passo non va, torna com'era. Se la chiave manca (cartella arrivata da un altro computer) Fioca non scrive niente e chiede la frase. **Ho già una frase** riapre chat e copie cifrate altrove. Il telefono funziona come prima. Restano in chiaro le impostazioni degli strumenti esterni, l'elenco delle repo, le copie dei file cambiati e le note dei progetti.
### Copie e ripristino

- Chat e impostazioni: sempre sul computer. Sul Mac in `~/Library/Application Support/Lume/dati.json`, su Windows in `%APPDATA%\Lume\dati.json`. Senza la cifratura (sopra) sono file normali.
- **Copie sul computer.** Una copia al giorno in `backup/`, accanto (restano le ultime sette) e una prima di ogni versione nuova (le ultime tre). In **Impostazioni › Dati**, dalla finestra, **Ripristina** rimette chat e progetti di quella copia, dopo averne fatta una di quelle di adesso. Se all'avvio il file delle chat è rovinato, Fioca riparte da sola dall'ultima copia buona e lo dice sopra la chat: quello che hai scritto da quel giorno in poi può mancare. Il file rovinato resta nella cartella dei dati.
- In Impostazioni › Dati, **Copia ogni settimana**: scegli una cartella (meglio un disco esterno) e Fioca ci salva da sola chat e progetti una volta a settimana, in file `fioca-chat-AAAA-MM-GG.json`; restano gli ultimi quattro, gli altri file della cartella non si toccano. La cartella non viene mai creata da Fioca: se manca (disco scollegato) lo dice. Si sceglie solo dal computer. Si rimette con **Rimetti una copia**. Dopo averla scritta, e poi una volta al giorno quando serve, Fioca la riapre: sotto la cartella dice quante chat contiene, e se non si apre manda una notifica e tiene le copie vecchie.
- **Copia in iCloud Drive (Mac).** In Impostazioni › Dati, accanto alla copia settimanale, **Usa iCloud Drive** sceglie la cartella «Fioca» dentro iCloud Drive. La copia non è cifrata: chi entra nel tuo account Apple può leggere le chat.
- In Impostazioni, **Scarica una copia** salva chat e progetti; **Rimetti una copia**, solo dal computer, li sostituisce. Prima salva quelli di adesso in `backup/` (restano le ultime tre di queste copie) e dice se qualche chat resta fuori. Indirizzo del modello, chiave e Python restano quelli del computer.
- In Impostazioni › Dati, **Libera spazio** toglie i file che Fioca ha lasciato nella cartella temporanea del computer (programmi provati, scansioni, installer scaricati, se più vecchi di dieci minuti) e dice quanto spazio torna. **Rifai l'indice di ricerca** fa dimenticare i numeri della ricerca per significato: alla ricerca dopo si rifanno per tutte le chat, anche per i documenti allegati a quelle vecchie (la prima volta è lenta).
- Con il Web acceso, se incolli nel campo solo un indirizzo compaiono i tasti **Riassumi** e **Punti chiave**: un clic manda la domanda con il link.
- Le schede di studio sbagliate tornano dopo 1, 3 e 7 giorni: nel menu della chat, **Da ripassare oggi · N** apre solo quelle di oggi. Se le sai, passano al passo dopo; dopo il settimo giorno non tornano più.
- Con la batteria sotto il 30% il digest, la chiusura del mese e le cartelle controllate aspettano il caricatore («In attesa del caricatore» nella loro riga) e partono appena lo colleghi; mai saltati. Si spegne in Impostazioni › Generali › **Aspetta il caricatore**; un computer senza batteria non aspetta mai.
- Sempre in Impostazioni › Dati, **Spazio sul disco** dice quanto resta dove stanno le chat e le copie. Sotto i 5 GB la riga lo dice e arriva una notifica, una al giorno al massimo.
- In Impostazioni › Dati, **Importa…** (solo dalla finestra) porta qui le chat che hai esportato da ChatGPT o da Claude: scegli lo zip (o il file conversations.json) e le chat entrano nel progetto «Importate», con le loro date, cercabili come le altre. Si legge tutto sul computer; una chat già importata non si ripete, e quelle più vecchie dei giorni in cui Fioca tiene le chat restano fuori (te lo dice).
- In Impostazioni › Dati, **Esporta i miei dati** scrive una cartella che si apre anche senza Fioca: una pagina per ogni chat, più progetti, istruzioni, automazioni e impostazioni. Chiavi, token e indirizzi segreti restano fuori; la cartella è in chiaro anche con le chat cifrate. Non serve per rimettere le chat: per quello c'è la copia.

## Scrivere a Fioca da Telegram

In **Impostazioni › Strumenti › Bot Telegram**, spento di partenza e solo dal computer che fa da server. Crei un bot con @BotFather, incolli il **token** (resta sul computer, cifrato) e scrivi gli **id** di chi può scrivere (li dà @userinfobot): chi non è nell'elenco non riceve nessuna risposta, e senza id il bot non risponde a nessuno. Fioca chiede lui i messaggi a Telegram, quindi non si apre nessuna porta. Con **Manda anche le automazioni** il risultato di un’automazione arriva anche al bot (solo il titolo, se ha letto Calendario, promemoria, documenti, una cartella o strumenti esterni). Ogni persona ha la sua chat «Telegram · Nome» tra quelle di Fioca; `/nuova` ne comincia una nuova, `/stato` dice se il modello risponde e `/ultima` rimanda l'ultima risposta. Il bot risponde solo con un modello che resta sul computer, senza ricerca web e senza le schede che agiscono (Calendario, file, programmi, strumenti esterni). **Telegram vede quello che scrivete**: quelle conversazioni non restano soltanto sul computer. I messaggi più vecchi di 10 minuti non si rispondono. Al bot puoi mandare anche una foto o un file (PDF, Word, Excel, testo), con o senza domanda: li legge il modello di casa. Anche quelli passano da Telegram.

## Chiedere da altre app, sul computer

L'indirizzo `fioca://chiedi?testo=…` apre Fioca con la domanda già scritta in una chat vuota: **non parte da sola**, la mandi tu con Invio, così un link non fa lavorare il modello al posto tuo. Per esempio `fioca://chiedi?testo=Riassumi%20gli%20appunti`. Lo puoi usare da Comandi Rapidi (azione **Apri URL**), da una nota o da un'altra app. Funziona sull'app installata, su Mac e su Windows.

**Chiedere su un testo selezionato (Mac).** In Impostazioni › Generali accendi **«Chiedi a Fioca» nel menu Servizi**. Poi, in qualsiasi app, selezioni del testo, tasto destro › Servizi › **Chiedi a Fioca**: Fioca si apre con il testo scritto, da mandare tu. Spegnendo l'interruttore la voce sparisce.

**Oggi.** Nella chat nuova compaiono gli appuntamenti e i promemoria di oggi (sul Mac, con Calendario o Promemoria accesi) e le risposte che le automazioni hanno scritto oggi: un clic apre la loro chat. Dal telefono ci sono solo le automazioni. Il modello non c’entra.

**La finestra rapida.** Con **⌥Spazio** (su Windows **Ctrl+Alt+Spazio**), da qualsiasi app, compare una barra al centro dello schermo: scrivi, Invio manda, e la risposta scorre sotto. **⌘Invio** apre quella chat nella finestra grande, **Esc** chiude, e anche un click fuori la mette via. La domanda diventa una chat nuova, nel progetto di base. Si apre anche con `fioca://rapida`. Sul Mac c'è anche l'icona nella barra dei menu, con «Chiedi a Fioca» e «Nuova chat». Puoi cambiare i tasti in Impostazioni › Generali (**Scorciatoia della finestra rapida**, anche «Nessuna»). Se un'altra app usa già gli stessi tasti, Fioca li lascia a lei: scegline altri. Se hai del testo copiato, sotto il campo ne vedi l’inizio con **Riassumi** e **Traduci**; scrivendo, la riga sparisce.

Quando una risposta scritta dalla finestra dura **più di 20 secondi** e la finestra non è in primo piano, arriva una notifica: toccandola si apre la chat. Dal telefono e dalle automazioni non arriva (le automazioni hanno già la loro).

## Strumenti e ricerca del modello

**Timer.** Scrivi «ricordamelo tra 30 minuti» (da 1 minuto a 7 giorni: «ricordamelo domani»): sotto la risposta compare una scheda con i minuti che mancano, e **Annulla** per fermarlo. Allo scadere la stessa chat riceve un messaggio e, se la finestra non è in primo piano, arriva una notifica che la apre (anche se stai guardando un'altra chat). I timer restano anche se chiudi Fioca: suonano alla riapertura. Fino a dieci insieme. Per un'ora precisa del giorno (alle 15) usa un promemoria o un evento.

**Ricerca web approfondita.** In Impostazioni › Modello, con Web acceso il modello fa almeno due ricerche con parole diverse, legge 4-6 pagine e dice dove le fonti non concordano. Se ha cercato ma letto poche pagine, Fioca gli indica quali aprire tra quelle trovate. Più completa, più lenta.

**Il tuo SearXNG.** Se in casa hai un server SearXNG (con il formato JSON acceso nelle sue impostazioni), scrivi il suo indirizzo in Impostazioni › Modello, sotto l'indirizzo del modello, e la ricerca web parte da lì invece che da DuckDuckGo. Se il server non risponde, Fioca ripiega su DuckDuckGo. L'indirizzo si cambia solo dal computer.

**Meteo, cambi e Wikipedia.** Con Web acceso il modello ha tre strumenti in più: **meteo** (adesso e fino a 7 giorni, da Open-Meteo), **cambio di valuta** (con i tassi del giorno della Banca centrale europea, indicativi) e **Wikipedia** (l'inizio della voce più adatta). Rispondono con dati veri invece di andare a memoria, e la fonte compare tra le fonti della risposta. Escono solo il nome del posto o le parole cercate; per i cambi, niente di tuo. Con Web spento non ci sono.

**Pagine lunghe.** Quando una pagina non entra tutta, il modello non riceve più solo l'inizio: riceve l'inizio e i paragrafi che parlano della tua domanda, con «[...]» dove manca qualcosa.

**Chiamate scritte come testo.** Alcuni modelli piccoli, invece di usare uno strumento, ne scrivono la chiamata come testo (un pezzo di JSON). Se la risposta è fatta solo di questo e lo strumento c'era, Fioca la esegue lo stesso e il modello va avanti.

**Pagine lette e spazio nella chat.** Il testo delle pagine lette dal web resta per la risposta che le ha lette e per il messaggio dopo; poi al modello restano solo titolo e indirizzo, così la chat ha spazio per continuare. Se ti serve di nuovo un dettaglio, con Web acceso il modello può riaprire la pagina.

## Foto, voti e condivisione

**Testo da una foto (Mac).** Sulla miniatura di una foto allegata il tasto **Aa** legge il testo con il riconoscimento di Apple, sul computer, e lo scrive nel messaggio sotto quello che c'è già. Se il modello della chat non vede le immagini (per esempio `qwen2.5-coder`), Fioca lo fa da sola: legge il testo delle foto e lo passa al modello al posto delle foto, che restano nella chat. Una foto senza scritte arriva come «nessun testo leggibile», e il modello lo dice.

**PDF scansionati (Mac).** Un PDF fatto di sole immagini viene letto da Fioca con il riconoscimento del testo di Apple, sul computer: entra come documento di testo (fino a 30 pagine) e va bene anche a un modello che non vede le immagini. Sul telefono e su Windows le pagine entrano ancora come foto.

**Risposte buone o da migliorare.** Dal menu **Altro** sotto una risposta, «Risposta buona» o «Risposta da migliorare»; riscegliere la stessa voce toglie il segno. Resta solo sul computer, e torna con le copie rimesse.

**Condividere una chat dal Mac.** Nel menu sotto una risposta, **Manda con AirDrop…** apre la condivisione del Mac con la chat in PDF.

## Dagli altri dispositivi

**Più computer con Fioca a casa.** Se hai Fioca su due computer, il secondo si annuncia come `lume-nome.local`. In **Impostazioni › Telefono**, «Altri computer con Fioca», segni nome e indirizzo (solo nomi `.local` o indirizzi di casa, fino a 5): sul telefono compare un link «Apri …» per ognuno. Ogni computer tiene le sue chat, le sue impostazioni e il suo codice d'accesso.

Fioca deve essere aperta sul computer, e il dispositivo sulla stessa Wi-Fi. La prima volta il sistema può chiedere di lasciar entrare le connessioni: accetta (su Windows, per le reti private).

**Computer.** In Chrome apri [lume-lemon-eight.vercel.app](https://lume-lemon-eight.vercel.app) e consenti l'accesso alla rete locale: cerca il computer da sola. Safari non chiede quel permesso: vai su [http://lume.local:8787](http://lume.local:8787).

**iPhone.** L'icona va creata da `lume.local`, non dalla pagina pubblica.

1. In **Safari** apri `http://lume.local:8787` e aspetta di vedere la chat.
2. **Condividi** › **Aggiungi a Home**, poi conferma.
3. Apri Fioca dall'icona.

Aperta dall'icona restano solo l'ora e la batteria. Se vedi ancora i tasti di Safari, l'icona ha un bordo bianco o doppio, o il titolo in alto è sfumato, toglila e rifai i passi.

**Chiedi a Fioca, da un iPhone.** Un comando manda il testo che hai selezionato e mostra la risposta. Fioca è aperta sul computer, l’iPhone è sulla stessa Wi-Fi, e **Solo questo computer** è spento. La chat resta nell’elenco, senza prendere il posto di quella che stavi guardando. Il testo può arrivare a 20.000 caratteri.

1. In **Comandi Rapidi** crea un comando e chiamalo **Chiedi a Fioca**.
2. Aggiungi **Ottieni contenuto dell’URL**.
3. Indirizzo `http://lume.local:8787/api/chiedi`, metodo **POST**.
4. Corpo **JSON**: un campo `text` con **Input delle scorciatoie**.
5. Intestazione `Content-Type` con valore `application/json`.
6. Aggiungi **Ottieni valore del dizionario**, chiave `answer`, poi **Mostra risultato**.
7. Nei dettagli del comando attiva **Mostra nel foglio di condivisione** e accetta il testo. Da una pagina: seleziona, **Condividi**, **Chiedi a Fioca**.

Se `answer` è vuoto, la chiave `errore` dice perché. Se il comando smette di aspettare, apri Fioca: la chat c’è lo stesso.

Con il **codice** acceso: in Impostazioni › Telefono copia il link. Nel comando aggiungi l’intestazione `Authorization` con valore `Bearer ` seguito dal pezzo del link dopo `accesso=`.

**Quattro comandi pronti.** Hanno tutti la stessa forma di **Chiedi a Fioca** (passi 2–6): cambia solo il testo che mandi. Al posto di **Input delle scorciatoie** metti il testo qui sotto, scritto a mano nel campo `text`; per il primo aggiungi prima **Detta testo** e usa il suo risultato.

| Nome del comando | Testo del campo `text` | Dove si usa |
| --- | --- | --- |
| **Chiedi a Fioca a voce** | il risultato di **Detta testo** | Siri («Ehi Siri, chiedi a Fioca a voce»), tasto Azione, Apple Watch |
| **Cosa ho oggi?** | `Cosa ho oggi in agenda?` | Siri, Home, Watch |
| **Riassumi gli appunti** | `Riassumi in cinque righe gli appunti che ti do.` + **Appunti** (la clipboard) | Foglio di condivisione, Mac |
| **Digest al volo** | `Fammi un digest delle notizie di oggi sui miei argomenti.` | Siri, Home |

Nella barra, **Questa settimana** apre i sette giorni, da lunedì a domenica, con gli eventi e i promemoria del Mac: Fioca legge soltanto, senza il modello. Altrove il foglio dice che lì non c’è. «Cosa ho oggi?» legge il Calendario solo se è acceso in Impostazioni e la chat non usa il Web. Su un iPhone il comando smette di aspettare dopo un po': per il digest apri Fioca, la chat c’è lo stesso. Dal Mac puoi anche usare l’azione **Apri URL** con `fioca://chiedi?testo=…`, che scrive la domanda senza mandarla.

**Una pagina per la schermata Home.** Se vuoi solo chiedere, riassumere o tradurre un testo, apri in Safari `http://lume.local:8787/rapido` e scegli **Condividi** › **Aggiungi a Home**. L'icona si apre su un campo con tre tasti: **Chiedi** manda il testo com'è, **Riassumi** lo riassume, **Traduci** lo porta in italiano (in inglese, se è già italiano). La risposta compare sulla pagina e **Apri la chat** la porta in Fioca. Serve Fioca aperta sul computer e **Solo questo computer** spento. Non è ancora provata su un iPhone vero.

**Android.** In **Chrome** apri [lume-lemon-eight.vercel.app](https://lume-lemon-eight.vercel.app), premi **Installa l'app** (o dal menu «Aggiungi a schermata Home») e consenti la rete locale.

**Con il QR, senza scrivere l'indirizzo.** Sul computer premi **Mostra il QR** e inquadralo con la fotocamera del telefono. Il tasto è in **Prime prove › Metti Fioca sul telefono**, alla riga **Telefono** di **Prepariamo Fioca** e in **Impostazioni › Telefono**. Con il codice acceso il QR contiene il codice: chi lo inquadra entra.

**Sul telefono.** Lo storico si apre dal menu in alto a sinistra o trascinando verso destra. **Condividi** apre il foglio di sistema, o copia il testo. Con l'iPhone in silenzioso **Leggi** non si sente. Se il computer è in stop o Fioca è chiusa compare una candela spenta con **Fioca non si raggiunge**; si ricollega da sola, e un messaggio non partito resta in attesa e parte appena può. Compare anche aprendo l’icona a computer spento, se il telefono si è collegato negli ultimi 30 giorni. La chat segue il dito e si allontana mostrando il menu: basta un colpetto veloce, e un tocco sulla chat la riporta. Nel riquadro del messaggio un tasto solo apre modo, modello, Web, ragionamento e piano; «Leggi» e «Riscrivi» stanno in **Altro**.

Dal telefono si cambiano quasi tutte le impostazioni. Solo dal computer: Python, indirizzo del modello, tipo di server, chiave, giorni delle chat, apertura all'accensione e **Rimetti una copia**.

### Chi può entrare

Di partenza chiunque sia sulla tua Wi-Fi può aprire Fioca, e quindi leggere le chat. In Impostazioni:

- **Solo questo computer**: gli altri dispositivi non la trovano più.
- **Codice per gli altri dispositivi**: serve il link copiato dal computer, o il suo QR.

Dopo aver cambiato queste due voci premi **Salva** e riapri le Impostazioni: lì trovi il link e il QR giusti.

### Da fuori casa

Così com'è, da fuori non si collega. Si può fare con [Tailscale](https://tailscale.com), una rete privata tra i tuoi dispositivi: **non è stato provato**.

1. Installa Tailscale sul computer e sul telefono, con lo stesso account.
2. Sul telefono apri `http://NOME-DEL-COMPUTER:8787` (il nome è quello che Tailscale mostra; vanno bene anche il nome `.ts.net` o l'indirizzo `100.…`).
3. Il computer deve essere acceso, non in stop, con Fioca aperta.

Non aprire la porta 8787 sul router: Fioca non è fatta per stare su internet. La pagina pubblica non raggiunge il computer da fuori, va usato l'indirizzo qui sopra.

## Chi l'ha fatta e la licenza

In fondo alle Impostazioni: chi ha creato Fioca, la licenza (AGPL-3.0, [in parole semplici](../NOTICE)), e il codice sorgente.

## Aggiornamenti

All'apertura, e da **Fioca › Cerca aggiornamenti…**, l'app installata guarda se su GitHub c'è una versione più nuova. Se c'è, chiede conferma, scarica, controlla il file e si aggiorna. Le chat non si toccano. Su Windows il menu compare premendo **Alt**.

Dopo un aggiornamento, alla prima apertura **Cosa c'è di nuovo** lo dice in poche righe, sul computer e sul telefono. Si riapre da **Impostazioni → Novità**.

Chi ha il codice aggiorna con `git pull` e `npm run installa`.

Sul telefono, dopo un aggiornamento la pagina si ricarica da sola; mentre sta rispondendo compare invece **Aggiorna Fioca**. Se non compare, chiudi Fioca dall'elenco delle app aperte e riaprila dall'icona.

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

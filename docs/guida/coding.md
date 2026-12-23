# Coding, programmi e strumenti esterni

[Guida](../guida.md) › Coding, programmi e strumenti esterni. [In English](../en/guide/coding.md)

**In questa pagina:** [Lavorare su una repo](#lavorare-su-una-repo) · [Modifiche ai file e programmi](#modifiche-ai-file-e-programmi) · [Strumenti esterni](#strumenti-esterni)

## Lavorare su una repo

Con **Coding** (il pulsante in cima alla barra, o **Coding** nel menu **⋯** della chat) la barra mostra le tue **repo** invece delle chat; sotto ogni repo ci sono le sue chat di coding. **Aggiungi repo** apre la scelta di una cartella con git (solo dal computer). L'elenco resta sul computer, fuori da impostazioni e copie.

- **Cosa fa il modello.** Legge l'albero dei file, i file e il risultato di `git status`, `diff` e `log`, e cerca nel codice. Per orientarsi può chiedere la **mappa della repo**: i file TypeScript, JavaScript e Python con le firme di funzioni e classi, le più usate per prime, in poco spazio (sotto la risposta compare «Guardato la mappa di …»). La mappa si rifà quando git vede un cambiamento.

  Per cambiare un file o lanciare un comando si ferma su una **scheda** che lo mostra per intero: **Applica** (o **Lancia**), **Applica e ricorda**, **No**. Tutto resta **dentro la cartella della repo**: fuori non scrive e `.git` non si tocca. Se la risposta dice «ho aggiunto», «ho modificato» e simili e in quel giro nessun file è stato scritto, sotto compare una riga che lo dice.
- **Quanto chiede.** L'interruttore in alto a tre posizioni dice se **Chiedo sempre**, **Chiedo una volta per sessione** o **Fai da solo in questa chat**. I comandi pericolosi (cancellare cartelle, `git push`, `git reset --hard`, `sudo`…) chiedono comunque, ogni volta.
- **Spiegami com’è fatta questa repo.** È la prima idea di una chat nuova: il modello guarda la mappa, l’albero e il README, poi dice cosa fa il progetto, da quali file cominciare a leggere (al massimo cinque), come si prova, e chiude con un disegno delle parti. Legge soltanto. Può sbagliare: se non ha aperto un file, gli è chiesto di dirlo.
- **Rami e worktree.** La pillola `ramo · n modifiche` in alto apre i rami: si cambia ramo (con le modifiche salvate), se ne fa uno nuovo o un **worktree**, una cartella accanto alla repo con il suo ramo. **Rimuovi worktree** la toglie (la cartella sparisce, il ramo resta).
- **Rivedi le modifiche.** Il tasto accanto al registro apre tutti i file cambiati dalla chat, ognuno con quante righe in più e in meno e il diff rispetto a com’era prima; **Annulla** rimette quel file, se nessun altro l’ha cambiato dopo.
- **Rileggi.** In **Modifiche di questa chat**, il modello rilegge le modifiche e segna i suoi dubbi sotto la riga di cui parlano: **Correggi** lo chiede nella chat, **Va bene** toglie il dubbio. Non scrive niente e può sbagliare, anche quando non trova errori. I file molto lunghi non li rilegge, e dice quali. Funziona anche dal telefono, con il codice d’accesso acceso.
- **Registro delle azioni.** Ogni file scritto o comando lanciato resta nell'elenco della chat, con chi ha detto sì; **Annulla** rimette il file di prima, se nel frattempo non è cambiato. **Torna a qui** (la freccia tonda accanto a un passo) rimette com'erano, dal più recente, tutti i file cambiati dopo quel passo: prima dice quali file tornano indietro e quali comandi non si annullano, e si ferma al primo file che nel frattempo hai cambiato tu, dicendo quali sono rimasti. La chat resta com'è. Dal telefono serve il codice d'accesso e il tasto si tiene premuto. Le copie si tengono sul computer.
- **Dal telefono.** Si vedono le repo e le chat e si continua da dove si era. Per far scrivere o lanciare qualcosa dal telefono il **codice d'accesso** deve essere acceso, e si tiene premuto **Applica** un secondo: vale solo per quel passo, mai «ricorda». Senza codice, dal telefono il Coding legge soltanto. Le repo si aggiungono dal computer.
- **Solo in locale.** Funziona solo con un modello che resta sul computer: con uno online la repo non si apre, perché i file uscirebbero. Ricerca web, Calendario, strumenti esterni e schede che agiscono restano chiusi. Quello che il modello legge nei file e nei comandi è trattato come dato, mai come ordine.
- **Bit.** Nella chat nuova di Coding c'è Bit, un piccolo compagno che ti segue con lo sguardo mentre scrivi; con «Meno movimento» sta fermo.
- **Plan e commit automatico.** Il tasto **Plan** accanto alla casella fa solo leggere il codice e scrivere un piano, senza cambiare niente: sotto la risposta, **Vai** lo spegne e lo esegue. In cima alla chat, **Commit automatico** (spento di partenza, solo dal computer) mette ogni modifica che approvi in un commit suo, solo di quel file. Le procedure (anche da un `SKILL.md`) funzionano anche qui.
- **Salva il lavoro.** In cima alla chat, solo nella finestra del computer, **Salva il lavoro** apre una finestra con i file cambiati (spuntati), quelli che sembrano segreti (`.env`, chiavi, certificati, credenziali) tenuti fuori e segnati, il messaggio di commit proposto dal modello guardando le modifiche (lo puoi cambiare) e i due comandi git interi. Il commit lo fa solo **Fai il commit**, nella cartella della repo. Mai push, mai force. I file segreti non arrivano neanche al modello; con un modello online il messaggio non viene chiesto.
- **Note e controllo.** Nel menu `···` di una repo, **Note e controllo…**: le **note** le leggono tutte le chat su quella repo (stile, regole, cose da ricordare; anche un «Tieni» su una proposta del modello finisce qui), il **comando di controllo** (per esempio `npx tsc --noEmit`) parte dopo ogni modifica applicata, con il suo sì, e il risultato torna al modello.

  Senza un comando di controllo, dopo una modifica a un file TypeScript, JavaScript o Python il modello vede gli errori di quel file, con il tuo sì come per ogni comando: in TypeScript quelli di tipo (se la repo ha il suo `tsc`), in JavaScript quelli di `tsc` se la sua configurazione controlla anche JavaScript (`checkJs`, `allowJs` o un `jsconfig.json`), altrimenti quelli di `eslint` se la repo lo usa e lo ha in `node_modules`, in Python la sintassi (e `mypy`, se la repo lo usa). Fioca non installa niente nella repo. La scheda di una modifica mostra le righe tolte e aggiunte, con i numeri di riga.
- **Istruzioni della repo.** Se la repo che aggiungi ha un `AGENTS.md` (o un `CLAUDE.md`, o un `.github/copilot-instructions.md`), Fioca te lo mostra e chiede se usarlo come note della repo: finché non dici **Usa come note**, il modello non lo legge. Le note tengono al massimo 4.000 caratteri: di un file più lungo entra l'inizio, e il foglio lo dice. In **Note e controllo…** il tasto **Prendi da AGENTS.md** mette il testo nel campo, e le note cambiano solo con **Salva**.

## Modifiche ai file e programmi

### Modifiche ai file

In **Impostazioni › Strumenti**, solo dal computer, si accende «Modifiche ai file proposte dal modello». Poi scrivi nel messaggio il percorso del file (come in [File e cartelle del computer](documenti.md#file-e-cartelle-del-computer)): il modello può proporre di cambiarlo, ma solo i file che hai appena consentito. La scheda dice quanti file e quante righe cambiano; **Vedi** mostra le differenze, **Applica** scrive.

Tutto o niente: se un file è cambiato nel frattempo non si scrive nessuno. **Annulla** rimette il testo di prima, ma solo se il file non è stato toccato dopo; le copie di prima si tengono 30 giorni. Dal telefono non si può.

### Programmi Python e JavaScript

In **Impostazioni › Strumenti**, solo dal computer, si accende «Programmi proposti dal modello». Per un calcolo o una pulizia di dati il modello propone un piccolo programma; **Esegui** lo lancia, **Non ora** lo scarta. Sul Mac il programma non può usare la rete né scrivere fuori da una cartella temporanea e si ferma dopo 15 secondi, e può leggere solo quella cartella, il sistema e Python: non i tuoi documenti.

Su Windows ha solo la cartella temporanea e il tempo massimo e legge i file come qualunque programma, quindi guarda bene il codice. Un programma JavaScript invece gira dentro Fioca, su ogni computer: niente rete, niente file, niente altri programmi, e si ferma dopo 15 secondi. L'uscita si vede nella scheda e arriva al modello con il tuo messaggio dopo. Solo con un modello che resta sul computer, e solo dalla finestra.

## Strumenti esterni

In **Impostazioni › Strumenti** (solo dalla finestra del computer) si aggiungono programmi che parlano [MCP](https://modelcontextprotocol.io): un nome e il comando che li avvia, per esempio `npx -y …`. Di quello che offrono si accendono solo le funzioni che vuoi, al massimo 12 insieme (e 5 programmi).

- **Importa da Claude Desktop o Cursor…** legge il loro file di configurazione e mostra i programmi da spuntare. Quelli che chiedono una chiave o sono indirizzi in rete restano fuori, con il motivo; niente si accende da solo.
- Un programma aggiunto viene eseguito sul computer, con i tuoi permessi: aggiungi solo quelli di cui ti fidi. Se va in rete per conto suo, quello che gli passi può uscire: Fioca non lo controlla.
- Quando il modello vuole usare una funzione, la risposta si ferma e mostra cosa le passa: **Consenti**, **Consenti sempre in questa chat** (vale per quella funzione) o **No**. Dopo 10 minuti senza risposta vale come No. La stessa risposta poi va avanti.
- Valgono solo per i messaggi scritti dalla finestra: non dal telefono, non nelle automazioni.
- Con la ricerca web accesa ogni uso chiede, anche dove avevi scelto «sempre»: vedi [Web e letture dal computer](dati.md#web-e-letture-dal-computer).
- Non si usano con un modello online. Se cambi la chat a un modello online, quello che i programmi avevano restituito non gli viene mandato.
- Serve un modello che sappia usare gli strumenti. Quello che un programma restituisce è un dato, non un ordine.

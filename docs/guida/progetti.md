# Chat, progetti e memoria

[Guida](../guida.md) › Chat, progetti e memoria. [In English](../en/guide/projects.md)

**In questa pagina:** [Ritrovare e tenere le chat](#ritrovare-e-tenere-le-chat) · [Progetti](#progetti) · [Documenti del progetto](#documenti-del-progetto) · [Cosa ricorda Fioca](#cosa-ricorda-fioca)

## Ritrovare e tenere le chat

- Rinomina, elimina, **Cerca** per titolo e dentro i messaggi. Nel campo si possono scrivere anche `modello:gemma`, `dopo:2026-12-01` e `prima:2026-12-10`. Con Ollama su questo computer e il modello `embeddinggemma` (`ollama pull embeddinggemma`, circa 600 MB) sotto i risultati compare **Per significato**: le chat che parlano della stessa cosa con altre parole.

  Fioca non scarica il modello da sola e il testo delle chat non esce dal computer; i numeri che le rappresentano stanno nel file `embeddings.json` accanto alle chat e si aggiornano da soli quando Fioca non sta scrivendo e c'è posto, oppure alla ricerca dopo (cancellalo se vuoi toglierli subito). **Elimina** non chiede conferma: per qualche secondo c’è **Annulla**, in basso. Se la chat stava rispondendo, la risposta si ferma.
- Il titolo lo propone il modello dopo la prima risposta; quello che scrivi tu resta.
- **Cestino**: una chat cancellata resta 7 giorni in **Cestino (n)**, in fondo alla barra laterale; da lì si **ripristina**, si elimina subito (due click) o si svuota tutto. Le chat vuote e quelle temporanee non ci finiscono. Per togliere una chat subito e senza cestino, nel suo menu c’è **Cancella tutto…**: dopo una conferma sparisce anche dalla ricerca per significato e dalle copie che Fioca tiene sul computer (restano quelle che hai scaricato tu).
- **Chat temporanea**: il fantasmino accanto a **Nuova chat** ne apre una che non si salva: non va su disco, né nelle copie, né nella ricerca per significato. Sparisce quando apri un'altra chat o chiudi Fioca. Un fantasma con le palpebre ti segue con lo sguardo; con «Meno» movimento resta fermo. Non la salvi nemmeno per sbaglio: copia ciò che ti serve prima di uscire.
- **Fissa in cima**: due chat restano sopra le altre e non scadono.
- Con un numero di giorni nelle Impostazioni (0 le tiene tutte), all'avvio restano le chat toccate in quel periodo. Chi installa da zero parte da 0, se alla prima apertura non sceglie 30; chi aveva già Fioca resta com'era. Le chat vuote si tolgono, tranne quella aperta.
- Negli ultimi tre giorni un riquadro dice quante chat stanno per cancellarsi: **Guarda quali** le mostra e le fa fissare, **Va bene** lo toglie, su quel dispositivo, finché non se ne aggiungono altre. Le chat scritte da un’automazione, a cui non hai risposto, non lo fanno comparire: sono comunque nell’elenco.
- Nessuna chat si cancella senza tre giorni di preavviso (con meno di quattro giorni di durata, un po’ meno). Se Fioca è rimasta chiusa, alla riapertura le chat scadute restano, compare l’avviso e se ne vanno a un avvio di tre giorni dopo o più. **Rimetti una copia** invece non riporta le chat già scadute, e lo dice. Aprire una chat non basta a salvarla: va fissata, oppure ci si scrive di nuovo.

### Cerca nelle chat passate

Se chiedi di qualcosa detto prima («cosa avevamo deciso per il bagno?»), il modello può cercare nelle tue chat su questo computer e rispondere citando da quale chat viene; sopra la risposta compare «Ho cercato nelle chat». Cerca per parole e, se il modello piccolo della ricerca è installato ed entra in memoria accanto a quello della chat, anche per significato: trova la chat sulle piastrelle anche se chiedi della ristrutturazione.

L'indice si prepara da solo quando Fioca non sta scrivendo e c'è posto in memoria, così non serve aprirlo a mano la prima volta. Legge soltanto, salta le chat temporanee e non c'è con un modello online né nelle chat di coding.

- In Impostazioni › Dati, **Importa…** (solo dalla finestra) porta qui le chat che hai esportato da ChatGPT o da Claude: scegli lo zip (o il file conversations.json) e le chat entrano nel progetto «Importate», con le loro date, cercabili come le altre. Si legge tutto sul computer; una chat già importata non si ripete, e quelle più vecchie dei giorni in cui Fioca tiene le chat restano fuori (te lo dice).

## Progetti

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

## Documenti del progetto

Polizze, contratti, listini che servono sempre in quel progetto non vanno più allegati ogni volta. Dai puntini del progetto, **Documenti…** apre il loro foglio; **Aggiungi documenti…** (solo dalla finestra del computer) prende PDF, Word, Excel e file di testo, fino a 30 per progetto; **Aggiungi una cartella…** prende quelli di una cartella e delle sue sottocartelle (il nome è il percorso nella cartella), dice «Aggiunti 28 file.

Saltati 5.» e, aperta la lista, cosa è stato saltato e perché. **Dal telefono**, nello stesso foglio, **Fotografa un foglio…** apre la fotocamera o le foto (fino a 6, una per pagina): il Mac ne legge il testo, il documento prende il nome dalla prima riga e la foto non resta. Se Fioca gira su Windows le foto non si leggono. Dal telefono si aggiunge soltanto: per togliere serve la finestra.

Sotto l'elenco, solo dalla finestra, **Cerca nei documenti** trova i pezzi con Invio, senza svegliare il modello: nome del file, pagina ed estratto. Quando una domanda lo richiede, il modello ci cerca dentro lo stesso (sopra la risposta compare «Ho cercato nei documenti», con i file e le pagine) e dice da quale documento viene quello che usa. Nella cartella del progetto compare la riga **Documenti · 3**.

**Dov’è la carta:** con il segnaposto accanto a un documento scrivi dove tieni l’originale («faldone blu, 12»). Lo vedi nell’elenco e nel Fascicolo, e la ricerca lo trova. Solo nella finestra del computer.

Se la risposta cita una pagina trovata così, «[pagina N]» diventa il chip «p. N»: nella finestra del computer un clic apre il testo di quel documento a quella pagina (Fioca tiene solo il testo, non il file). Dal telefono resta testo semplice.

Con Ollama su questo computer e il modello piccolo `embeddinggemma` già scaricato, la ricerca del modello trova anche i pezzi che dicono la cosa con altre parole («posso cambiare idea?» trova il «diritto di ripensamento»): Fioca prepara i numeri dei pezzi quando non scrive, mai durante una risposta e senza scaricare niente; senza il modello piccolo si cerca solo per parole.

Di un PDF si leggono fino a 600 pagine. Un libro ePub, o un PDF con l'indice, ha anche il tasto [**Ripassa**](documenti.md#studio), un capitolo al giorno.

- Fioca tiene solo il **testo** dei documenti, su questo computer, cifrato se le chat lo sono. Sul Mac un PDF scansionato (fatto di immagini) viene letto con il riconoscimento del testo del Mac, lo stesso delle foto, e un PDF che ha già un testo tiene quello. Su Windows una scansione non ha testo e viene rifiutata.
- I documenti **non entrano nelle copie** (del giorno, settimanali, «Scarica una copia»): tieni gli originali. Entrano invece in **Esporta i miei dati**.
- Il modello li cerca **solo se resta su questo computer**: con un modello online i documenti non escono. Con **Web** acceso, prima di cercarci dentro chiede sopra la risposta, come per il Calendario (dal telefono e nelle automazioni con Web acceso non li cerca).
- Dal telefono si vede l'elenco e si può chiedere; aggiungere e togliere si fa dal computer.
- Eliminando il progetto si cancellano anche i suoi documenti.

### Fascicolo

Dai puntini del progetto, **Fascicolo** mette in una pagina una cosa di casa (auto, caldaia, affitto, gatto). In alto: fino a quando vale l'assicurazione, quanto hai speso quest'anno e la prossima scadenza. Sotto: documenti per tipo, date, spese, contatti, lettere scritte e chat. Ogni numero apre il suo documento. Si stampa.

La **Linea del tempo** mette su dodici mesi le scadenze, i documenti e gli eventi aggiunti al Calendario dalle chat del progetto. Un clic su un mese mostra cosa c’è. Solo nella finestra del computer.

I documenti nuovi si leggono una volta sola con **Leggi N documenti nuovi**, col modello del progetto, solo se è su questo computer. Contano solo le spese con una data, fino a oggi. Dal telefono si vedono solo i nomi dei documenti, i contatti e le lettere delle chat, e le chat.

## Cosa ricorda Fioca

Se da una risposta esce un fatto stabile su di te, compare **Tenere in nota?**: **Tieni** lo aggiunge a quelle cose da ricordare (del progetto, se la chat è in un progetto), **No** lo scarta. Niente viene scritto da solo.

- **Memoria.** Oltre a proporre righe nuove, il modello può proporre di **riscrivere** o **togliere** una riga della nota «cose da ricordare», per esempio se dici che ti sei trasferito. Una scheda sotto la risposta mostra cosa cambia: la nota si cambia solo con **Tieni**.

Quando le note si allungano, **Riordina le note** (Impostazioni › Memoria) fa proporre al modello di unire le righe doppie e togliere quelle superate. Ogni proposta si accetta o si rifiuta; poi si salva come sempre. Non parte con un modello online. Se le note sono abbastanza lunghe, una volta al mese Fioca lo ricorda sopra la chat: «Non ora» aspetta un altro mese.

**Cosa sa Fioca di te** (Impostazioni › Memoria) elenca, riga per riga e progetto per progetto, tutto quello che Fioca ricorda. Dal computer ogni riga si corregge (la matita) o si toglie (la croce), e **Togli tutto** chiede prima; le modifiche valgono con **Salva**. Dal telefono si legge soltanto. Le note stanno con le chat, cifrate se la cifratura è accesa.

# Web, istruzioni e altre app

[Guida](../guida.md) › Web, istruzioni e altre app. [In English](../en/guide/web-and-instructions.md)

**In questa pagina:** [Cercare sul web](#cercare-sul-web) · [Il contesto](#il-contesto) · [Le mie istruzioni](#le-mie-istruzioni) · [Il piano](#il-piano) · [Da altre app, sul computer](#da-altre-app-sul-computer)

## Cercare sul web

- Con il Web acceso, se incolli nel campo solo un indirizzo compaiono i tasti **Riassumi** e **Punti chiave**: un clic manda la domanda con il link.
- **Aiuto per le ricerche lunghe.** Con il Web acceso, per un confronto o una rassegna che richiede di aprire più pagine il modello può affidare la ricerca a un aiuto: cerca e legge in un contesto a parte (al massimo 4 pagine) e restituisce solo un riassunto con le fonti, così la chat non si riempie. I passi dell'aiuto si vedono sopra la risposta. Non c'è niente da accendere.

### Ricerca web approfondita

In Impostazioni › Modello, con Web acceso il modello fa almeno due ricerche con parole diverse, legge 4-6 pagine e dice dove le fonti non concordano. Se ha cercato ma letto poche pagine, Fioca gli indica quali aprire tra quelle trovate. Più completa, più lenta.

### Il tuo SearXNG

Se in casa hai un server SearXNG (con il formato JSON acceso nelle sue impostazioni), scrivi il suo indirizzo in Impostazioni › Modello, sotto l'indirizzo del modello, e la ricerca web parte da lì invece che da DuckDuckGo. Se il server non risponde, Fioca ripiega su DuckDuckGo. L'indirizzo si cambia solo dal computer.

### Meteo, cambi e Wikipedia

Con Web acceso il modello ha tre strumenti in più: **meteo** (adesso e fino a 7 giorni, da Open-Meteo), **cambio di valuta** (con i tassi del giorno della Banca centrale europea, indicativi) e **Wikipedia** (l'inizio della voce più adatta). Rispondono con dati veri invece di andare a memoria, e la fonte compare tra le fonti della risposta. Escono solo il nome del posto o le parole cercate; per i cambi, niente di tuo. Con Web spento non ci sono.

### Pagine lunghe

Quando una pagina non entra tutta, il modello non riceve più solo l'inizio: riceve l'inizio e i paragrafi che parlano della tua domanda, con «[...]» dove manca qualcosa.

### Chiamate scritte come testo

Alcuni modelli piccoli, invece di usare uno strumento, ne scrivono la chiamata come testo (un pezzo di JSON). Se la risposta è fatta solo di questo e lo strumento c'era, Fioca la esegue lo stesso e il modello va avanti.

### Pagine lette e spazio nella chat

Il testo delle pagine lette dal web resta per la risposta che le ha lette e per il messaggio dopo; poi al modello restano solo titolo e indirizzo, così la chat ha spazio per continuare. Se ti serve di nuovo un dettaglio, con Web acceso il modello può riaprire la pagina.

## Il contesto

Sotto il riquadro, sul computer, c'è **contesto N%**: quanto della memoria di lavoro del modello occupa la chat. Dal 70% compare un avviso con **Compatta**: il modello riassume la conversazione, un pezzo per volta se è lunga, e da lì usa il riassunto. I messaggi restano visibili e, con un modello che resta sul computer, se serve un dettaglio che nel riassunto manca il modello li cerca di nuovo (sopra la risposta compare «Ho cercato nelle chat»). Con un server in formato OpenAI la percentuale non c'è, perché il limite non si conosce; l'avviso compare solo per chat molto lunghe.

### Riassunto da sola

Con **Riassumi da sola le chat lunghe** acceso (Impostazioni › Modello, acceso di partenza), quando una chat passa il 70% Fioca non aspetta il tuo Compatta: finita la risposta, mentre leggi, riassume la parte vecchia e tiene parola per parola gli ultimi due scambi. Se scrivi prima che abbia finito, lascia perdere e risponde. Non vale con un modello online né nelle automazioni. Se lo stesso modello dà errore due volte di fila in una chat, sopra il campo compare un avviso che suggerisce Compatta, una chat nuova o un modello più piccolo.

## Le mie istruzioni

Testi pronti che usi spesso, da salvare una volta. Si aprono da **Le mie istruzioni**, in **Altro** nella barra a sinistra: **Nuovo testo pronto** chiede un nome e il testo, **Usa** lo mette nel messaggio, **Modifica** lo cambia o lo elimina. Scrivendo **/** all'inizio del messaggio compare l'elenco sopra il campo: si filtra scrivendo, frecce e Invio scelgono (Esc chiude). Con il ⌘K, scrivendo una parola del nome, compaiono come «Testo pronto: nome». Si salvano e si usano anche dal telefono. Al massimo 100. La copia scaricata non li comprende.

### Richieste a campi

Se il testo ha degli spazi tra graffe, come `Scrivi a {cliente} per la fattura di {mese}`, usandolo compare un piccolo modulo con un campo per ognuno: **Manda** parte quando sono tutti pieni, con i valori al loro posto. Con una procedura, i valori arrivano al modello nel messaggio, una riga ciascuno. I valori viaggiano solo nel messaggio.

### Procedure

Una procedura è un'istruzione che non si incolla: Fioca la *segue* per rispondere al messaggio che scrivi dopo. **Nuova procedura** chiede un nome, una riga su a cosa serve e i passi, uno per riga. Si sceglie dall'elenco di **/** (porta l'etichetta «procedura») o da **Usa**: sopra il campo compare «Procedura: nome», con la croce per toglierla. I passi vanno al modello insieme al messaggio; nella chat resta il tuo testo, con il nome della procedura sotto.

**Esporta** salva la procedura in un file Markdown con intestazione (`name`, `description`), come un `SKILL.md`; **Importa un file** ne legge uno. Si legge solo il testo: gli script di una cartella di skill non si aprono e non si eseguono.

Se i passi sono **numerati** (`1.`, `2.`…), diventano il **piano** sopra la risposta e si spuntano mentre Fioca lavora, senza che il modello debba scriverlo; con il tasto **Piano** acceso resta il solito giro: prima il piano, poi il tuo «Vai».

Una procedura si può anche legare a un **progetto** (campo «Procedura di partenza»: vale per il primo messaggio di ogni chat del progetto, se non ne scegli un'altra) e a un'**automazione** (campo «Procedura»: la richiesta la segue a ogni giro). I due campi compaiono solo se hai almeno una procedura. Con **Tiene un taccuino** una procedura si ricorda qualcosa da un uso all'altro: il modello lo riscrive alla fine, e lo leggi e cambi dal modulo.

### Il modello sceglie da sé

Se non scegli niente, il modello vede il nome e la riga «a cosa serve» delle tue procedure (fino a 20) e, quando la richiesta ne ricorda chiaramente una, la apre e la segue (se il messaggio contiene tutte le parole del nome della procedura, Fioca glielo ricorda in coda): sopra la risposta compare «Segue la procedura «nome»», e i passi numerati diventano il piano. Le procedure senza la riga su a cosa servono non le vede: si usano solo scegliendole tu. Non vale nelle automazioni, che seguono la loro.

## Il piano

Quando una richiesta vuole più passi con gli strumenti (per esempio cercare, leggere e poi calcolare), il modello li scrive in un elenco sopra la risposta e li spunta mentre lavora. Non chiede permessi in più. Quanto lo usa dipende dal modello.

Con il tasto **Piano** (accanto a Web e Ragiona, solo in Chat) il modello scrive prima i passi e si ferma: **Vai** lo fa partire, **Cambia** ti riporta al campo per dire cosa cambiare, **No** lascia stare. Il tasto resta acceso finché non lo spegni.

## Da altre app, sul computer

L'indirizzo `fioca://chiedi?testo=…` apre Fioca con la domanda già scritta in una chat vuota: **non parte da sola**, la mandi tu con Invio, così un link non fa lavorare il modello al posto tuo. Per esempio `fioca://chiedi?testo=Riassumi%20gli%20appunti`. Lo puoi usare da Comandi Rapidi (azione **Apri URL**), da una nota o da un'altra app. Funziona sull'app installata, su Mac e su Windows.

### Chiedere su un testo selezionato (Mac)

In Impostazioni › Generali accendi **«Chiedi a Fioca» nel menu Servizi**. Poi, in qualsiasi app, selezioni del testo, tasto destro › Servizi › **Chiedi a Fioca**: Fioca si apre con il testo scritto, da mandare tu. Spegnendo l'interruttore la voce sparisce.

### La finestra rapida

Con **⌥Spazio** (su Windows **Ctrl+Alt+Spazio**), da qualsiasi app, compare una barra al centro dello schermo: scrivi, Invio manda, e la risposta scorre sotto. **⌘Invio** apre quella chat nella finestra grande, **Esc** chiude, e anche un click fuori la mette via. La domanda diventa una chat nuova, nel progetto di base. Si apre anche con `fioca://rapida`. Sul Mac c'è anche l'icona nella barra dei menu, con «Chiedi a Fioca» e «Nuova chat».

Puoi cambiare i tasti in Impostazioni › Generali (**Scorciatoia della finestra rapida**, anche «Nessuna»). Se un'altra app usa già gli stessi tasti, Fioca li lascia a lei: scegline altri. Se hai del testo copiato, sotto il campo ne vedi l’inizio con **Riassumi** e **Traduci**; scrivendo, la riga sparisce.

Quando una risposta scritta dalla finestra dura **più di 20 secondi** e la finestra non è in primo piano, arriva una notifica: toccandola si apre la chat. Dal telefono e dalle automazioni non arriva (le automazioni hanno già la loro).

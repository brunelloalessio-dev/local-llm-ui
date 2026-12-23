import type { NewsEdition } from '../../whatsNew'
import { newsOlder } from './newsOlder'

// What is new after an update: few plain lines, replaced at the releases that have something to show.
export const news = {
  title: 'Cosa c’è di nuovo',
  // Newest first, three or four lines each: whoever skips updates sees the ones in between (see `newsToShow`).
  editions: [
    {
      v: '3.9.0',
      lines: [
        {
          icon: 'scan',
          text: 'Evidenzia nel PDF: selezioni una frase, scegli un colore o scrivi una nota, e salvi una copia. L’originale non cambia.'
        },
        {
          icon: 'bell',
          text: 'Ascolta: un documento letto ad alta voce, con la frase accesa. Riaprendolo riparte da dove eri, anche dal telefono.'
        },
        {
          icon: 'steps',
          text: 'Ripassa: un libro tra i documenti di un progetto, un capitolo al giorno, con dieci righe, la mappa e cinque schede.'
        },
        {
          icon: 'share',
          text: 'Riempi un modello Word, dal +: un Word con i campi tra parentesi e un Excel, una lettera per riga.'
        }
      ]
    },
    {
      v: '3.8.0',
      lines: [
        {
          icon: 'steps',
          text: 'Scrivi con Fioca, dal +: un testo accanto alla chat. Fioca propone le modifiche, tu accetti quelle che vuoi.'
        },
        {
          icon: 'scan',
          text: 'Il testo si salva da solo nella Raccolta, ed esce in Word e PDF con titoli ed elenchi veri.'
        },
        {
          icon: 'bell',
          text: '«Organizza la festa di Luca sabato 9 gennaio»: evento, promemoria, lista e messaggio in una scheda, con un clic solo.'
        },
        {
          icon: 'steps',
          text: 'La barra è più corta: tieni in alto le voci che usi, le altre stanno in Altro. Si trovano anche con ⌘K.'
        }
      ]
    },
    {
      v: '3.7.0',
      lines: [
        {
          icon: 'bell',
          text: 'Nella barra, Stamattina: impegni, scadenze e cosa aspetta te su una pagina sola, anche pronta ogni mattina.'
        },
        {
          icon: 'steps',
          text: 'Carte di oggi: le schede di studio di tutte le chat in un mazzo solo, ogni giorno quelle giuste. Anche dal telefono.'
        },
        {
          icon: 'scan',
          text: 'Fotografa un esercizio: un indizio alla volta, e il risultato solo se lo chiedi.'
        },
        {
          icon: 'services',
          text: 'Fotografa il frigo per avere le ricette, o un menù straniero per averlo tradotto riga per riga.'
        }
      ]
    },
    {
      v: '3.6.0',
      lines: [
        {
          icon: 'bell',
          text: 'Sotto ogni risposta c’è Ricordamelo: trova la data nel testo e propone il promemoria.'
        },
        {
          icon: 'scan',
          text: 'Fotografa una tabella, anche scritta a mano: diventa un foglio, con le celle da controllare in ambra.'
        },
        {
          icon: 'services',
          text: 'Nella barra, Spese e acquisti: l’anno dalle carte dei tuoi progetti, e le cose comprate con la garanzia.'
        },
        {
          icon: 'steps',
          text: 'Dopo una riunione, decisioni e compiti da spuntare; sulle bollette, quanto spenderai in un anno.'
        }
      ]
    },
    {
      v: '3.5.0',
      lines: [
        {
          icon: 'scan',
          text: 'Fotografa una carta: con la macchina fotografica accanto al + Fioca dice cos’è, entro quando e cosa fare.'
        },
        {
          icon: 'search',
          text: 'Sotto un contratto allegato, Controlla il contratto: durata, disdetta, penali e costi, con la loro pagina.'
        },
        {
          icon: 'steps',
          text: 'Nei puntini di un progetto c’è il Fascicolo: scadenze, spese e contatti in una pagina che si stampa.'
        },
        {
          icon: 'bell',
          text: 'Importi e date delle foto si leggono due volte: se non tornano sono in ambra, e tocchi quello giusto.'
        }
      ]
    },
    {
      v: '3.3.0',
      lines: [
        {
          icon: 'steps',
          text: 'Chiedi un grafico di un Excel o CSV allegato: i numeri vengono dal foglio, e un tocco mostra le righe.'
        },
        {
          icon: 'search',
          text: 'In un PDF o un libro selezioni una frase e chiedi; ⌘K cerca anche nei documenti dei progetti.'
        },
        {
          icon: 'share',
          text: 'Lettere al fornitore o alla ditta da bollette e preventivi; copie di un documento con i dati coperti.'
        },
        {
          icon: 'bell',
          text: 'Con «Riascolta i vocali» acceso, anche i vocali del telefono si risentono dal computer.'
        }
      ]
    },
    {
      v: '3.2.0',
      lines: [
        {
          icon: 'bell',
          text: 'Riascolta i vocali: si accende in Impostazioni › Dati, poi un clic su una frase la fa risentire. Solo Mac.'
        },
        {
          icon: 'steps',
          text: 'Ricette, preventivi, grafici e altre schede vengono più spesso: se una non si legge, Fioca la richiede.'
        }
      ]
    },
    {
      v: '3.1.0',
      lines: [
        {
          icon: 'search',
          text: '«Traduci un documento» dal tasto +: un Word o un PDF intero, con titoli e tabelle al loro posto, e i numeri controllati.'
        }
      ]
    },
    {
      v: '3.0.0',
      lines: [
        {
          icon: 'share',
          text: 'Un altro computer di casa apre questa Fioca in una finestra sua: si associa con un codice, e le chat restano qui.'
        },
        {
          icon: 'search',
          text: '⌘F cerca dentro il PDF, il libro o il testo aperto; e i PDF con la password si aprono.'
        },
        {
          icon: 'bell',
          text: '«Confronta le bollette» dice se è salito il prezzo o il consumo; «ho comprato la lavatrice» tiene scontrino e garanzia.'
        },
        {
          icon: 'quick',
          text: 'Sotto un vocale, «Rispondi» scrive il messaggio da incollare; nelle riunioni un clic su una frase la fa riascoltare.'
        }
      ]
    },
    {
      v: '2.34.0',
      lines: [
        {
          icon: 'share',
          text: '«Scrivi la disdetta della palestra» dà una lettera da correggere, firmare e salvare in PDF o Word.'
        },
        {
          icon: 'quick',
          text: 'I vocali di WhatsApp diventano testo, in ordine, anche dal telefono; e i libri ePub si leggono a capitoli.'
        },
        {
          icon: 'search',
          text: 'Da un estratto conto trova gli abbonamenti e quanto costano; due o tre preventivi finiscono affiancati.'
        },
        {
          icon: 'bell',
          text: 'In «Questa settimana» le scadenze dei tuoi documenti; e «fammi il menu della settimana» fa anche la spesa.'
        }
      ]
    },
    {
      v: '2.33.0',
      lines: [
        { icon: 'share', text: 'Firmi un PDF disegnando la firma sulla pagina, e le foto diventano un PDF.' },
        {
          icon: 'steps',
          text: 'Raccolta: «Tieni» conserva fogli, tabelle e grafici. Il foglio ha SE, CERCA.VERT, date e ⌘Z.'
        },
        {
          icon: 'scan',
          text: 'Segni un punto su una foto, o copri una parte privata; e «Fatto, e adesso?» ti guida passo passo.'
        },
        {
          icon: 'quick',
          text: 'Schede per una mail, un contatto e una ricetta con le dosi; e dal menu ⋯ il traduttore a due.'
        }
      ]
    },
    {
      v: '2.32.0',
      lines: [
        {
          icon: 'share',
          text: 'Scheda PDF: chiedi di unire, dividere, girare pagine o compilare un modulo, e salvi tu.'
        },
        { icon: 'quick', text: 'Due chat affiancate, e la foto di una finestra per chiedere «dove clicco per…».' },
        {
          icon: 'steps',
          text: 'Giorni e orari si scelgono da un calendario; progetti, chat e liste si riordinano trascinando.'
        },
        { icon: 'scan', text: 'Dal telefono fotografi un foglio e il suo testo entra tra i documenti del progetto.' }
      ]
    },
    {
      v: '2.31.0',
      lines: [
        {
          icon: 'search',
          text: 'Formule, tabelle ordinabili e grafici vivi nelle risposte; una tabella si apre come foglio.'
        },
        { icon: 'quick', text: '«Chiedi a margine»: una domanda a parte accanto alla chat, che puoi tenere.' },
        { icon: 'steps', text: 'Date a parole, statistiche, equazioni, telefoni e codici QR: li fa Fioca, esatti.' },
        { icon: 'bell', text: 'I documenti del progetto si trovano anche per significato, non solo per parole.' }
      ]
    },
    {
      v: '2.26.0',
      lines: [
        {
          icon: 'search',
          text: 'Spese dai documenti: «raccogli le spese per il 730» dà una tabella con i totali giusti.'
        },
        { icon: 'steps', text: 'Il calcolo dei giorni a una data (Natale, una scadenza) non si incarta più.' }
      ]
    },
    {
      v: '2.25.0',
      lines: [
        { icon: 'quick', text: 'Web, Ragiona e Piano acceso hanno un pallino ambra: si vede a colpo d’occhio.' },
        { icon: 'steps', text: 'Sul telefono il menu ha righe scritte e le Impostazioni un menu «Sezione».' },
        { icon: 'bell', text: 'Chiudendo le Impostazioni con campi non salvati, Fioca chiede cosa farne.' }
      ]
    },
    {
      v: '2.24.0',
      lines: [
        {
          icon: 'search',
          text: 'Grafici nella chat: chiedi «un grafico delle spese» e Fioca disegna barre, linee o torta.'
        },
        { icon: 'steps', text: 'Ogni automazione può avere il suo modello, per esempio il digest su uno più grosso.' },
        { icon: 'quick', text: 'La riga sotto il campo è più corta: dove resta la chat e un anello per il contesto.' }
      ]
    },
    {
      v: '2.23.0',
      lines: [
        { icon: 'quick', text: 'Parla con Fioca: parli, risponde a voce e torna ad ascoltarti, a mani libere.' },
        { icon: 'steps', text: 'Una candela a tutto schermo segue la tua voce e quella di Fioca.' },
        { icon: 'bell', text: '«In sottofondo» lascia una pallina sopra le altre finestre, da spostare dove vuoi.' }
      ]
    },
    {
      v: '2.22.0',
      lines: [
        { icon: 'search', text: 'Confronta due Word, PDF o testi: la tabella prima/dopo la fa Fioca, non il modello.' },
        { icon: 'quick', text: '«Convertimi 30 gradi» dà le letture in Celsius, Fahrenheit e kelvin.' },
        { icon: 'steps', text: 'Meno falsi allarmi sui numeri: somme e differenze del documento non sono segnalate.' },
        { icon: 'bell', text: 'Con un modello online, IBAN, codici fiscali, email e telefoni restano nascosti.' }
      ]
    },
    {
      v: '2.21.0',
      lines: [
        { icon: 'steps', text: '«Rifai» su un pezzo selezionato lo riscrive nella risposta, con «Annulla».' },
        { icon: 'quick', text: 'Domande a bottoni quando manca un dato, e liste da spuntare anche dal telefono.' },
        { icon: 'search', text: 'Confronta due Excel, allega email .eml, cita le pagine dei documenti.' },
        {
          icon: 'bell',
          text: 'Sul Mac la fiamma respira mentre Fioca scrive; una scheda prima delle riunioni.'
        }
      ]
    },
    {
      v: '2.20.0',
      lines: [
        {
          icon: 'search',
          text: 'Porta qui le chat di ChatGPT e Claude, e una cartella intera nei documenti del progetto.'
        },
        {
          icon: 'quick',
          text: 'Mentre il modello scrive puoi già scrivere: il messaggio resta «In coda» e parte da solo.'
        },
        { icon: 'bell', text: 'L’ora sui messaggi, la velocità della risposta e i comandi con «/».' },
        { icon: 'steps', text: 'Dal 26 dicembre, «Il tuo anno con Fioca»: i numeri dell’anno, senza testo.' }
      ]
    },
    {
      v: '2.18.0',
      lines: [
        {
          icon: 'quick',
          text: 'Sul telefono la barra laterale segue il dito; ricerca, condividi e Coding stanno nel menu ⋯.'
        },
        { icon: 'search', text: 'Si leggono le fatture elettroniche, e le somme su Excel e CSV le fa Fioca.' },
        {
          icon: 'bell',
          text: 'Sotto la chat nuova, «Oggi»; le scadenze del mese vanno in Calendario con un clic (Mac).'
        },
        { icon: 'steps', text: 'Nel Coding si rivedono tutti i file cambiati, ognuno con «Annulla».' }
      ]
    },
    {
      v: '2.17.0',
      lines: [
        { icon: 'bell', text: '«Questa settimana»: accanto alle automazioni, eventi e promemoria dei sette giorni.' },
        {
          icon: 'search',
          text: 'Si cerca nei documenti di un progetto senza il modello; sul Mac entrano le scansioni.'
        },
        { icon: 'steps', text: 'Nel Coding, «Torna a qui» rimette i file e il modello ha una mappa della repo.' },
        { icon: 'quick', text: 'Le riunioni si elencano e si riascoltano, e le schede di studio si riaprono.' }
      ]
    },
    {
      v: '2.16.0',
      lines: [
        { icon: 'search', text: 'Di Word ed Excel si leggono anche note, commenti e grafici, e i vecchi .doc e .xls.' },
        { icon: 'quick', text: 'Se Fioca si chiude mentre scrive, la risposta resta e «Continua» la riprende.' },
        { icon: 'steps', text: 'In «Come vanno i modelli» gli errori per tipo: foto, documenti, Web, Coding.' },
        { icon: 'bell', text: 'Nel Coding il modello vede gli errori anche dei file JavaScript.' }
      ]
    },
    {
      v: '2.15.0',
      lines: [
        {
          icon: 'search',
          text: 'Polizze e contratti restano nel progetto: «Documenti…» e il modello ci cerca dentro.'
        },
        { icon: 'bell', text: 'Con dei documenti nel progetto, l’automazione pronta «Chiusura del mese».' },
        { icon: 'steps', text: 'Sotto una risposta tradotta, «Accanto all’originale» affianca le due versioni.' }
      ]
    },
    {
      v: '2.14.0',
      lines: [
        {
          icon: 'steps',
          text: 'Dal menu di una chat, «Cancella tutto…»: sparisce anche dalle copie su questo computer.'
        },
        {
          icon: 'search',
          text: 'Scrivi «/esempi» nel messaggio: richieste ben fatte da usare con un modello piccolo.'
        },
        { icon: 'quick', text: 'In «Confronta» si vedono le parole cambiate, non solo le righe.' },
        { icon: 'bell', text: 'Nel Coding, dopo una modifica il modello vede gli errori di tipo del file.' }
      ]
    },
    {
      v: '2.13.0',
      lines: [
        { icon: 'search', text: 'Dal menu del modello, «Scarica un modello…»: l’elenco consigliato e l’avanzamento.' },
        {
          icon: 'bell',
          text: '«Metti dentista e palestra»: più eventi nella stessa scheda, ognuno con la sua spunta.'
        },
        { icon: 'quick', text: 'Le riunioni online si registrano con l’audio del computer, non solo il microfono.' },
        { icon: 'steps', text: '«Esegui» anche per JavaScript, chiuso dentro Fioca senza rete né file.' }
      ]
    },
    {
      v: '2.12.0',
      lines: [
        {
          icon: 'timer',
          text: 'Automazioni una volta al mese: il giorno 5, l’ultimo giorno o il primo giorno lavorativo.'
        },
        {
          icon: 'bell',
          text: 'Sulla scheda di un evento scegli il calendario, e se a quell’ora hai già un impegno te lo dice.'
        },
        { icon: 'steps', text: 'Ogni progetto può avere il suo modello, nel foglio del progetto.' },
        { icon: 'quick', text: 'Il modello comincia a caricarsi mentre scrivi: la prima risposta arriva prima.' }
      ]
    },
    {
      v: '2.11.0',
      lines: [
        {
          icon: 'steps',
          text: 'Allega un documento e chiedi di ripassarlo: arrivano le schede di studio, una alla volta.'
        },
        {
          icon: 'bell',
          text: 'Un evento proposto per il Calendario può avvisarti prima: 15 minuti, un’ora o il giorno prima.'
        },
        {
          icon: 'quick',
          text: '«Leggi» sotto la risposta, e una voce più naturale da scaricare in Impostazioni › Generali.'
        },
        {
          icon: 'search',
          text: 'Segnalibri in cima alla chat, «Prova» accanto ai modelli e i tempi della settimana in «Come vanno i modelli».'
        }
      ]
    },
    ...newsOlder
  ] as NewsEdition[],
  ok: 'Va bene',
  older: 'Le versioni più vecchie sono su GitHub',
  rowName: 'Novità',
  // The 2.0 story, three cards: shown only for that edition (see `NEWS_STORY`).
  story: {
    kicker: 'La luce fioca cresce',
    intro: 'Due novità grandi, poi tutto come sempre.',
    lockTitle: 'Le chat, chiuse a chiave',
    lockText:
      'La chiave resta nel Portachiavi. Dodici parole, da salvare in Password, la riportano su un altro computer.',
    codeTitle: 'Coding, con il tuo sì',
    codeText: 'Il modello legge la tua repo, scrive e lancia comandi solo dopo una scheda. Rami e worktree a un clic.',
    changes: '3 modifiche',
    newChat: '+ Nuova chat',
    apply: 'Applica',
    remember: '…e ricorda',
    no: 'No',
    back: 'Indietro',
    next: 'Avanti',
    start: 'Inizia',
    /** @param n the card shown @param of how many there are */
    place: (n: number, of: number) => `Scheda ${n} di ${of}`
  },
  rowNote: 'Cosa è cambiato con l’ultimo aggiornamento.'
}

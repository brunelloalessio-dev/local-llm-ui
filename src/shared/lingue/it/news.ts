import type { NewsEdition } from '../../whatsNew'

// What is new after an update: few plain lines, replaced at the releases that have something to show.
export const news = {
  title: 'Cosa c’è di nuovo',
  // Newest first, three or four lines each: whoever skips updates sees the ones in between (see `newsToShow`).
  editions: [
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
    {
      v: '2.8.0',
      lines: [
        {
          icon: 'cloud',
          text: 'Con Web acceso il modello guarda meteo, cambi della BCE e Wikipedia invece di andare a memoria.'
        },
        { icon: 'steps', text: 'I modelli piccoli scelgono meglio gli strumenti: ognuno ha un esempio da imitare.' },
        { icon: 'quick', text: 'Dopo due errori di fila, «Riprova con» un modello più piccolo.' },
        { icon: 'search', text: 'In Impostazioni › Modello vedi quanta memoria usa il modello, e la liberi.' }
      ]
    },
    {
      v: '2.7.0',
      lines: [
        { icon: 'steps', text: 'Il modello sceglie da sé una tua procedura, se la richiesta le somiglia.' },
        { icon: 'search', text: 'Chiedi «cosa avevamo deciso per…?»: cerca nelle tue chat passate.' },
        { icon: 'scan', text: 'Con un modello che non vede le foto, Fioca ne legge il testo e glielo passa.' },
        { icon: 'quick', text: 'Le chat lunghe si riassumono da sole, e i modelli dicono se entrano in memoria.' }
      ]
    },
    {
      v: '2.5.0',
      lines: [
        { icon: 'search', text: 'I tasti con la sola icona dicono cosa fanno: passaci sopra.' },
        { icon: 'steps', text: 'Chip, tasti e campi tutti della stessa misura, con il testo più leggibile.' },
        { icon: 'quick', text: 'Fogli e finestre da tastiera: Tab resta dentro, Esc li chiude tutti.' }
      ]
    },
    {
      v: '2.4.0',
      lines: [
        {
          icon: 'search',
          text: 'Foto e PDF si aprono a tutta finestra, con lo zoom. Gli altri file si mostrano nella loro cartella.'
        },
        {
          icon: 'steps',
          text: 'Due temi nuovi, Carta e Contrasto alto, e un suono a risposta finita, in Impostazioni › Aspetto.'
        },
        {
          icon: 'quick',
          text: 'Aggiungi qui una chat, tabelle in CSV, e i programmi Python non leggono più i tuoi documenti.'
        },
        {
          icon: 'share',
          text: 'Meno cose in mezzo: Prime prove si può togliere e le automazioni pronte si aprono quando vuoi.'
        }
      ]
    },
    {
      v: '2.3.0',
      lines: [
        { icon: 'search', text: '«Confronta» due documenti allegati e «Modalità lettura» per le risposte lunghe.' },
        {
          icon: 'steps',
          text: 'Menu più corti: «Altro» a gruppi, «Riscrivi», e la scheda «Aspetto» nelle Impostazioni.'
        },
        { icon: 'quick', text: 'Promemoria che si ripetono, e il bot Telegram legge foto e file.' },
        {
          icon: 'share',
          text: 'Prima di ogni versione nuova Fioca copia le chat: si rimettono da Impostazioni › Dati.'
        }
      ]
    },
    {
      v: '2.2.0',
      lines: [
        {
          icon: 'steps',
          text: 'In «Altro», «Continua da qui» apre una chat nuova che parte dal riassunto di quella lunga.'
        },
        { icon: 'quick', text: 'I progetti si trascinano, si rinominano e si eliminano insieme alle loro chat.' },
        {
          icon: 'search',
          text: 'Un carattere facile da leggere, «Libera spazio» e «Rifai l’indice» nelle Impostazioni.'
        }
      ]
    },
    {
      v: '2.1.0',
      lines: [
        { icon: 'steps', text: 'Quando una risposta va storta, una scheda dice cosa è successo e cosa puoi fare.' },
        { icon: 'search', text: 'In «Altro», «Cosa ho deciso finora» raccoglie decisioni e cose da fare della chat.' },
        { icon: 'quick', text: 'Ogni chat tiene la sua bozza, e Fioca si può bloccare con Touch ID.' },
        {
          icon: 'share',
          text: 'In Impostazioni › Dati, «Esporta i miei dati» scrive una cartella che si apre senza Fioca.'
        }
      ]
    },
    {
      v: '2.0.0',
      lines: [
        {
          icon: 'search',
          text: 'Puoi cifrare le chat e le copie: la chiave resta nel Portachiavi, dodici parole la riportano altrove.'
        },
        {
          icon: 'steps',
          text: 'La modalità Coding lavora su una tua repo: legge, scrive e lancia comandi, sempre dopo un tuo sì.'
        },
        { icon: 'quick', text: 'Rami e worktree si cambiano dalla barra in alto, e ogni passo si può annullare.' }
      ]
    },
    {
      v: '1.69.0',
      lines: [
        { icon: 'thumbs', text: 'Metti un segnalibro a un messaggio e ritrovalo da ⌘K scrivendo «segnalibri».' },
        {
          icon: 'steps',
          text: 'Dopo un «Rifai», l’icona a due colonne affianca le versioni e ti fa tenere quella che vuoi.'
        },
        { icon: 'bell', text: 'Tre automazioni pronte in più, e la Cronologia delle ultime esecuzioni.' },
        { icon: 'shortcuts', text: 'Premi «?» per vedere le scorciatoie da tastiera.' }
      ]
    },
    {
      v: '1.68.0',
      lines: [
        {
          icon: 'quick',
          text: 'Il fantasmino accanto a «Nuova chat» apre una chat temporanea: non si salva e sparisce quando esci.'
        },
        { icon: 'steps', text: 'Le chat cancellate restano 7 giorni nel Cestino, in fondo alla barra laterale.' },
        { icon: 'search', text: 'Il lucchetto in alto nella chat dice cosa resta sul computer e cosa esce.' },
        { icon: 'bell', text: 'Un’automazione può avvisarti solo se la risposta è cambiata.' }
      ]
    },
    {
      v: '1.67.0',
      lines: [
        {
          icon: 'quick',
          text: 'Puoi scrivere a Fioca da Telegram: lo accendi nelle Impostazioni e rispondono solo gli id che scegli tu.'
        },
        { icon: 'steps', text: 'Il taccuino di un’automazione si scrive anche con un modello piccolo.' }
      ]
    },
    {
      v: '1.66.0',
      lines: [
        {
          icon: 'steps',
          text: 'Un testo da rivedere si apre in un pannello accanto alla chat: accetti o rifiuti ogni modifica.'
        },
        {
          icon: 'share',
          text: 'Il modello può proporre modifiche ai file che nomini: le applichi tu, e puoi annullare.'
        },
        { icon: 'keyboard', text: 'Per un calcolo esatto propone un piccolo programma Python: lo lanci tu.' },
        { icon: 'quick', text: 'Il tasto con le onde registra una riunione e la trascrive sul Mac.' }
      ]
    },
    {
      v: '1.64.0',
      lines: [
        { icon: 'shortcuts', text: 'C’è il tema chiaro: Impostazioni › Generali › Tema, anche «Come il sistema».' },
        { icon: 'keyboard', text: 'Scegli la misura del testo, diversa sul telefono e sul Mac.' },
        { icon: 'steps', text: 'Un interruttore spegne le animazioni.' }
      ]
    },
    {
      v: '1.63.0',
      lines: [
        { icon: 'share', text: 'Dal Mac prendi una foto o una scansione con l’iPhone: «+» › «Da iPhone».' },
        {
          icon: 'search',
          text: 'Le chat hanno un’etichetta a colori, e la ricerca guarda anche dentro i documenti allegati.'
        },
        { icon: 'timer', text: 'I timer arrivano a 7 giorni: «ricordamelo domani».' },
        { icon: 'share', text: 'Esporti una sola risposta in Word o PDF, e le tabelle restano tabelle.' }
      ]
    },
    {
      v: '1.62.0',
      lines: [
        { icon: 'keyboard', text: 'Trascini un memo vocale e Fioca ne scrive le parole sul Mac, senza internet.' },
        { icon: 'search', text: 'La ricerca trova anche per significato e capisce «modello:», «dopo:» e «prima:».' },
        { icon: 'share', text: 'Esporti la chat anche in Word.' },
        { icon: 'steps', text: 'Anche una procedura può tenere un taccuino.' }
      ]
    }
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

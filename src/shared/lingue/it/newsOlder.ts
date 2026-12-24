// The news of the releases up to 2.18, newest first: whoever updates from an old version may still see some.
import type { NewsEdition } from '../../whatsNew'

export const newsOlder: NewsEdition[] = [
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
]

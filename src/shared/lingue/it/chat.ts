// Texts of the chat screen.
export const chat = {
  /** The «⋯» above a chat. */
  moreActions: 'Altre azioni',
  /** The heading between two days of a chat. */
  dayWords: { today: 'Oggi', yesterday: 'Ieri' },
  /** The list under a new chat. */
  today: { title: 'Oggi', more: (count: number) => (count === 1 ? 'e un altro' : `e altri ${count}`) },
  /** @param list numeri e date, separati da un punto */
  unchecked: (list: string) => `Non trovo nel documento: ${list}`,
  share: 'Condividi la chat',
  temporaryNote: 'Chat temporanea: non viene salvata e sparisce quando ne apri un’altra o chiudi Fioca.',
  temporaryTag: 'Temporanea',
  privacy: {
    telegramResults: 'Il risultato di questa automazione va anche al tuo bot',
    saving: 'Salvataggio',
    savingTemporary: 'Non viene salvata: sparisce quando esci',
    savingNormal: 'Resta tra le tue chat',
    button: 'Cosa resta sul computer?',
    model: 'Modello',
    web: 'Ricerca web',
    telegram: 'Telegram',
    calendar: 'Calendario',
    stays: 'Resta su questo computer',
    /** @param where The service that receives the chat. */
    goes: (where: string) => `Va online: ${where}`,
    /** @param where The address on the home network. */
    home: (where: string) => `Resta nella rete di casa: ${where}`,
    webOff: 'Spenta: niente esce',
    webOn: 'Accesa: le parole cercate escono',
    telegramOn: 'Questa chat passa dai server di Telegram',
    calendarOn: 'Il modello può leggerlo, solo con un modello che resta qui',
    calendarOff: 'Spento'
  },
  find: 'Cerca in questa chat',
  newChat: 'Nuova chat',
  chats: 'Conversazioni',
  closeChats: 'Chiudi conversazioni',
  previousMatch: 'Precedente',
  nextMatch: 'Successivo',
  /** @param at The match shown. @param total How many there are. */
  matchOf: (at: number, total: number) => `${at} di ${total}`,
  noMatch: 'Nessun risultato',
  closeFind: 'Chiudi ricerca',
  dropHere: 'Lascia la foto o il documento',
  summaryKept: 'Il modello tiene il riassunto. I messaggi restano in questa chat.',
  /** Line above the question of a new chat. */
  project: (name: string) => `Progetto ${name}`,
  question: 'Cosa vuoi sapere?',
  /** The candle of the new chat: a click puts it out, and it lights again by itself. */
  blow: 'Soffia sulla candela',
  /** Says that the questions leave the computer, and for where. */
  questionsGoTo: (service: string) => `Le domande vanno a ${service}.`,
  modelAtHome: (where: string) => `Il modello gira su un altro computer di casa (${where}).`,
  modelHere: 'Il modello gira sul tuo computer.',
  webHint: 'Attiva la ricerca web quando ti servono fonti aggiornate.',
  /** Ideas to tap on the new chat: the first row until 6 pm, the second after. */
  ideasDay: [
    'Aiutami a organizzare la mia giornata',
    'Riassumi un testo che incollo qui',
    'Spiegami in due frasi cosa sai fare'
  ],
  ideasEvening: [
    'Fammi un riassunto di quello che ho fatto oggi',
    'Aiutami a scrivere un messaggio',
    'Spiegami in due frasi cosa sai fare'
  ],
  homeScreen: 'I tasti di Safari spariscono se apri Fioca dall’icona sulla Home. Condividi, poi Aggiungi a Home.',
  homeScreenClose: 'Chiudi l’avviso',
  fixIt: 'Sistemalo',
  modelNotOnServer: (model: string) => `Il modello «${model}» non risulta su questo server.`,
  modelNotInstalled: (model: string) => `Il modello «${model}» non è installato.`,
  modelNotOnComputer: (model: string) => `Il modello «${model}» non è installato sul computer.`,
  veryLong: 'Questa chat è molto lunga.',
  /**
   * @param model Name of the model.
   * @param count Errors in a row.
   */
  modelStruggles: (model: string, count: number) =>
    `«${model}» ha dato errore ${count} volte di fila in questa chat. Prova Compatta, una chat nuova o un modello più piccolo.`,
  /**
   * Before sending: the model is not loaded and the computer has little free memory.
   * @param model Name of the model.
   */
  lowMemory: (model: string) =>
    `Il computer ha poca memoria libera per caricare «${model}»: la risposta potrebbe essere lenta. Chiudere qualche programma aiuta.`,
  /** How full the context is, from 0 to 100. */
  almostFull: (percent: number) =>
    `Contesto pieno al ${percent}%. Oltre il limite il modello perde i messaggi più vecchi.`,
  compact: 'Compatta',
  chatCopied: 'Chat copiata.',
  translate: 'Traduci',
  redo: 'Rifai',
  askAbout: 'Chiedi su questo',
  /** The two requests sent about a selected passage, which follows them. */
  explainRequest: 'Spiegami questo passaggio, restando su quello che dice:',
  redoRequest:
    'Rifai solo questo passaggio della tua risposta, con lo stesso senso e lo stesso tono ma scritto meglio. Rispondi solo con il passaggio nuovo, pronto da mettere al posto di quello vecchio, senza commenti:',
  translateRequest:
    "Traduci questo passaggio. Se è in italiano, traducilo in inglese. Se è in un'altra lingua, traducilo in italiano. Resta fedele al testo:",
  /** «Rifai» on a selected passage, which changes it in place inside the answer. */
  passage: {
    working: 'Riscrivo il pezzo…',
    undo: 'Annulla',
    keep: 'Va bene',
    failed: 'Non sono riuscito a rifare il pezzo.',
    close: 'Chiudi',
    label: 'Pezzo rifatto'
  },
  shortened: 'testo accorciato',
  edit: 'Modifica',
  versions: 'Versioni della risposta',
  previousAnswer: 'Risposta precedente',
  nextAnswer: 'Risposta successiva',
  compare: 'Confronta le versioni',
  compareTitle: 'Confronto tra due versioni',
  besideOriginal: 'Accanto all’originale',
  compareEarlier: 'Versione precedente',
  compareNow: 'Versione nella chat',
  keepVersion: 'Tieni questa',
  keepCurrent: 'Tieni quella nella chat',
  versionOf: (version: number, total: number) => `${version} di ${total}`,
  keepNote: 'Tenere in nota?',
  changeNote: 'Cambiare la nota?',
  noteAdd: 'Aggiungi',
  noteChange: 'Cambia',
  noteRemove: 'Togli',
  keep: 'Tieni',
  no: 'No',
  copy: 'Copia',
  copied: 'Copiato',
  shareAnswer: 'Condividi',
  stop: 'Stop',
  read: 'Leggi',
  /** File name of an exported answer with no first line. */
  answerName: 'risposta',
  exportMarkdown: 'Esporta .md',
  exportChat: 'Esporta la chat (.md)',
  printAnswer: 'Stampa la risposta',
  /** The button of a recipe, a list, a sheet and a menu. */
  print: 'Stampa',
  exportAnswerPdf: 'Esporta la risposta (.pdf)',
  exportAnswerDocx: 'Esporta la risposta (.docx)',
  exportAnswerImage: 'Esporta la risposta come immagine (.png)',
  exportChatPdf: 'Esporta la chat (.pdf)',
  exportChatHtml: 'Esporta la chat (.html)',
  exportChatDocx: 'Esporta la chat (.docx)',
  shareChat: 'Manda con AirDrop…',
  timer: {
    left: (minutes: number) => {
      if (minutes >= 1440) {
        const days = Math.floor(minutes / 1440)
        return `Manc${days === 1 ? 'a 1 giorno' : `ano ${days} giorni`}`
      }
      if (minutes >= 60) {
        const hours = Math.floor(minutes / 60)
        return `Manc${hours === 1 ? 'a 1 ora' : `ano ${hours} ore`}${minutes % 60 ? ` e ${minutes % 60} min` : ''}`
      }
      return minutes === 1 ? 'Manca 1 minuto' : `Mancano ${minutes} minuti`
    },
    /** @param time the hour, @param day the day when it is not today, empty otherwise */
    at: (time: string, day = '') => (day ? `Suona ${day} alle ${time}` : `Suona alle ${time}`),
    cancel: 'Annulla',
    done: 'Il timer è scaduto.',
    cancelled: 'Timer annullato.'
  },
  chatName: 'chat',
  more: 'Altro',
  readingMode: 'Modalità lettura',
  menuBack: 'Indietro',
  menuExport: 'Condividi ed esporta',
  menuVote: 'Vota la risposta',
  menuThisChat: 'Questa chat',
  menuAnswer: 'Risposta',
  menuChat: 'Chat',
  rewrite: 'Riscrivi',
  shorter: 'Più corta',
  longer: 'Più lunga',
  simpler: 'Più semplice',
  translateInto: 'Traduci in…',
  retry: 'Rifai',
  retryWith: 'Rifai con…',
  branch: 'Continua in una nuova chat da qui',
  branchBlocked: 'Dirama non c’è da qui: la chat è stata compattata, si può solo dall’ultima risposta.',
  branchShort: 'Dirama',
  /** @param title Title of the chat it continues. */
  asideTitle: (title: string) => `A margine · ${title}`,
  aside: 'Chiedi a margine',
  sidePanel: {
    title: 'A margine',
    quote: 'La risposta di cui parli',
    field: 'Domanda a margine',
    placeholder: 'Chiedi qualcosa su questa risposta',
    send: 'Invia',
    stop: 'Ferma',
    close: 'Chiudi',
    keep: 'Tieni',
    waiting: 'Aspetto che la chat finisca di rispondere.',
    note: 'Resta solo qui: chiudendo sparisce e la chat non cambia. Con «Tieni» diventa una chat.'
  },
  /** A chat of the list opened in the panel beside the open one. */
  besidePanel: {
    /** @param title Title of the chat in the panel. */
    region: (title: string) => `Chat a lato: ${title}`,
    expand: 'Apri al centro',
    close: 'Chiudi il pannello',
    field: 'Messaggio nella chat a lato',
    placeholder: 'Chiedi qualcosa in questa chat',
    card: 'C’è una scheda: apri la chat per usarla',
    /** @param model Name of the model of the chat in the panel. */
    otherModel: (model: string) => `qui risponde ${model}: passare da un modello all’altro richiede qualche secondo`
  },
  continuedTitle: (title: string) => `${title} · continua`,
  saveAsProcedure: 'Salva come procedura',
  procedureSaved: 'Procedura salvata',
  continueShort: 'Continua da qui con un riassunto',
  continuedRegion: 'Chat continuata da un’altra',
  /** @param title Title of the chat it comes from. */
  continuedFrom: (title: string) => `Continua da «${title}»`,
  continuedSummary: 'Riassunto con cui parte',
  continuedOpen: 'Apri la chat originale',
  bookmark: 'Metti un segnalibro',
  unbookmark: 'Togli il segnalibro',
  /** The chip above the chat that lists its bookmarks. */
  bookmarksHere: 'Segnalibri di questa chat',
  rateGood: 'Risposta buona',
  rateBad: 'Risposta da migliorare',
  code: 'codice',
  diagram: 'diagramma',
  chart: 'grafico',
  chartCopy: 'Copia i dati',
  chartCopied: 'Copiati',
  expensesTitle: 'Spese raccolte',
  expensesByCategory: 'Per categoria',
  expensesTotal: 'Totale',
  expensesNote: 'I totali li ha fatti Fioca: le voci le ha lette il modello, controllale.',
  expensesSkipped: (count: number) =>
    `${count} ${count === 1 ? 'riga non si è potuta leggere' : 'righe non si sono potute leggere'}: manca un importo o una voce.`,
  expensesCopy: 'Copia le spese',
  /** The tooltip of the download buttons that can also be dragged. */
  dragHint: 'Si può anche trascinare in una cartella o in una mail',
  expensesDownload: 'Scarica le spese',
  expensesCsv: 'CSV (un foglio solo)',
  expensesExcel: 'Excel (una scheda per categoria)',
  expensesSheet: 'Apri come foglio',
  expensesSheetName: 'Spese',
  table: 'Tabella',
  csv: 'CSV',
  /** @param name Name of the network. */
  qrWifi: (name: string) => `Wi-Fi «${name}»`,
  /** @param what What the code holds. */
  qrLabel: (what: string) => `Codice QR: ${what}`,
  /** The guide on a photographed window, one step at a time. */
  guide: {
    /** @param name The title of the window. */
    title: (name: string) => (name ? `Guida su «${name}»` : 'Guida sulla finestra'),
    step: (step: number) => `passo ${step}`,
    button: 'Fatto, e adesso?',
    over: 'Ho finito',
    note: 'Fa una foto sola di quella finestra e chiede il passo dopo.',
    /** What is sent with the new photo. */
    next: 'Fatto, e adesso? Questa è la finestra com’è ora.',
    gone: 'Quella finestra non c’è più: fotografane un’altra dal +.',
    online: (where: string) => `Con questo modello la foto va online: ${where}.`
  },
  sheet: {
    open: 'Foglio',
    openFile: 'Apri come foglio',
    /** @param rows How many rows are shown. */
    cut: (rows: number) => `Il foglio è più lungo: qui ci sono le prime ${rows} righe.`,
    fromFile: 'Le formule del file qui sono già risultati.',
    title: 'Foglio',
    name: 'Tabella',
    download: 'Scarica .xlsx',
    copy: 'Copia',
    copied: 'Copiato',
    close: 'Chiudi',
    formula: 'Formula',
    note: 'Le modifiche restano qui: la chat non cambia. Formule: SOMMA, MEDIA, SE, SOMMA.SE, CONTA.SE, CERCA.VERT, OGGI e i conti con le celle.',
    errors: { ref: '#RIF!', value: '#VALORE!', name: '#NOME?', cycle: '#CICLO!', missing: '#N/D' },
    truths: { yes: 'VERO', no: 'FALSO' },
    undo: 'Annulla',
    /** @param column The letter of the column. */
    column: (column: string) => `Colonna ${column}`,
    /** @param row The number of the row. */
    row: (row: number) => `Riga ${row}`,
    sortUp: 'Ordina A → Z',
    sortDown: 'Ordina Z → A',
    addLeft: 'Aggiungi a sinistra',
    addRight: 'Aggiungi a destra',
    addAbove: 'Aggiungi sopra',
    addBelow: 'Aggiungi sotto',
    removeColumn: 'Togli la colonna',
    removeRow: 'Togli la riga'
  },
  tableFilter: 'Filtra',
  tableFilterClear: 'Togli il filtro',
  /** @param shown Rows the filter keeps. @param total Rows of the table. */
  tableRows: (shown: number, total: number) => `${shown} di ${total} righe`,
  /** The question with buttons the model draws when a fact is missing. */
  choice: {
    title: 'Domanda',
    /** @param option The choice the person made. */
    chosen: (option: string) => `Hai scelto: ${option}`,
    /** @param count How many choices; only on the computer, where keys are. */
    keys: (count: number) => `Premi da 1 a ${count} per scegliere, oppure scrivi la risposta.`
  },
  redacted: {
    button: 'Copia senza dati personali',
    title: 'Copia senza dati personali',
    covered: 'Dati coperti',
    none: 'Non ho trovato IBAN, codici fiscali, email o telefoni da coprire.',
    kinds: {
      IBAN: (n: number) => (n === 1 ? '1 IBAN coperto:' : `${n} IBAN coperti:`),
      CF: (n: number) => (n === 1 ? '1 codice fiscale coperto:' : `${n} codici fiscali coperti:`),
      EMAIL: (n: number) => (n === 1 ? '1 email coperta:' : `${n} email coperte:`),
      TEL: (n: number) => (n === 1 ? '1 telefono coperto:' : `${n} telefoni coperti:`)
    },
    warning:
      'Qualcosa può sfuggire, e nomi e indirizzi restano: rileggi prima di mandarla. L’impaginazione non si tiene.',
    cut: 'Il documento era troppo lungo: la copia ne ha solo la prima parte.',
    save: 'Salva Word…',
    fileWord: 'senza dati'
  },
  viewer: {
    find: 'Cerca nel documento',
    open: 'Apri la foto',
    photo: 'Foto',
    in: 'Ingrandisci',
    out: 'Riduci',
    previous: 'Pagina precedente',
    next: 'Pagina successiva',
    /** @param page The one shown. @param total How many there are. */
    page: (page: number, total: number) => `${page} di ${total}`,
    show: 'Mostra nella cartella',
    gone: 'Il file non è più dov’era.',
    textOnly: 'Questo è il testo che Fioca ha letto dal file.',
    broken: 'Non riesco a disegnare questo PDF.',
    pictureOnly: 'Questa pagina è un’immagine: non c’è testo da selezionare.',
    askPlaceholder: 'Chiedi su questo…',
    askSend: 'Chiedi',
    dropPassage: 'Togli la frase',
    /** @param page The page a citation names. */
    pageShort: (page: number) => `p. ${page}`,
    chapterShort: (chapter: number) => `cap. ${chapter}`,
    openAtChapter: (chapter: number) => `Apri il libro al capitolo ${chapter}`,
    /** @param page The page a citation names. */
    openAtPage: (page: number) => `Apri il documento a pagina ${page}`
  },
  picture: 'Immagine',
  sources: 'Fonti',
  pagesRead: 'Pagine lette',
  /** Names of the two sides in a shared chat. */
  you: 'Tu',
  photoAttached: 'Foto allegata.',
  document: (name: string) => `Documento: ${name}`,
  writing: 'Scrivo…',
  waiting: 'Attendo il modello…',
  summarising: 'Riassumo la chat…',
  cannotSummarise: 'Non riesco a riassumere.',
  requestWritten: 'La richiesta è già scritta: premi invio.',
  cannotReadFile: 'Non riesco a leggere quel file.',
  readPages: (count: number) => (count === 1 ? 'Ho letto 1 pagina' : `Ho letto ${count} pagine`),
  calculated: 'Ho fatto i conti',
  plan: 'Il piano',
  stepDone: 'fatto',
  planProposed: 'Faccio così:',
  planGo: 'Vai',
  planChange: 'Cambia',
  planNo: 'No',
  pausedStopped: 'Fermata.',
  pausedLimit: 'Arrivata al limite dei passi.',
  /** The button, and the message it sends. */
  carryOn: 'Continua',
  pausedError: 'Si è interrotta.',
  carryOnSummary: 'Riassumi e prosegui',
  /** The message the button above sends. */
  carryOnSummaryMessage: 'Riassumi in due righe quello che hai scritto finora, poi prosegui da dove ti sei interrotto.',
  searchFailed: 'La ricerca non è riuscita',
  searched: 'Ho cercato in rete',
  /** A reason that already says Ollama is off, as the computer words it. */
  ollamaOffReason: (reason: string) => reason,
  ollamaOff: (reason: string) => `Ollama non è attivo${reason}. Avvialo e controlla l'URL nelle impostazioni.`,
  serverOff: (reason: string) => `Il server non risponde${reason}. Controlla l'URL nelle impostazioni.`,
  startAndCheck: "Avvialo e controlla l'URL nelle impostazioni.",
  /** The same, said on a phone or another computer: the address can only be changed on the home computer. */
  ollamaOffRemote: 'Ollama non è attivo sul computer di casa. Aprilo lì e riprova.',
  serverOffRemote: 'Il server del modello non risponde. Controllalo sul computer di casa e riprova.'
}

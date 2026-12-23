export const casella = {
  /** The phone's button for mode, model and switches. */
  controls: 'Come mandare il messaggio',
  messaggio: 'Messaggio',
  chiedi: 'Chiedi qualcosa',
  inAttesa: 'In attesa di Ollama: il messaggio parte da solo appena risponde.',
  inAttesaServer: 'In attesa del server: il messaggio parte da solo appena risponde.',
  inAttesaRemoto: 'In attesa del computer di casa: tieni aperta questa pagina, il messaggio parte da solo.',
  inCoda: 'In coda: il messaggio parte appena finisce la risposta.',
  annullaAttesa: 'Annulla',
  fotoAllegata: 'Foto allegata',
  togliFoto: 'Togli la foto',
  leggiTesto: 'Leggi il testo della foto',
  nessunTesto: 'Nessun testo trovato nella foto',
  contaFoto: (current: number, max: number) => `${current} di ${max} foto`,
  /**
   * Label of the button removing an attachment.
   * @param nome File name.
   */
  togli: (nome: string) => `Togli ${nome}`,
  paginaPersa: 'Non ricordo più il testo della pagina letta prima.',
  paginePerse: 'Non ricordo più il testo di alcune pagine lette prima.',
  rileggi: 'Rileggila',
  rileggiTutte: 'Rileggile',
  vaBene: 'Va bene così',
  /**
   * Request put before the draft to read a page again.
   * @param nome Titles or addresses of the pages, separated by semicolons.
   */
  chiediRilettura: (nome: string) => `Rileggi prima di rispondere: ${nome}.`,
  calendarioConWeb: 'Con Web acceso non leggo il Calendario. Spegnilo per questa domanda.',
  promemoriaConWeb: 'Con Web acceso non leggo i promemoria. Spegnilo per questa domanda.',
  spegniWeb: 'Spegni Web',
  accorciato: 'accorciato',
  aParti: 'lo leggo a parti',
  allega: 'Allega',
  foto: 'Foto',
  documento: 'Documento',
  daIphone: 'Da iPhone (foto o scansione)',
  /** Drawing on an attached photo before sending it. */
  photoMark: {
    open: 'Segna sulla foto',
    title: 'Segna sulla foto',
    area: 'La foto: trascina per disegnarci sopra',
    tools: { circle: 'Cerchio', arrow: 'Freccia', cover: 'Copri' },
    hints: {
      circle: 'Trascina intorno a quello che vuoi mostrare.',
      arrow: 'Trascina fino al punto da indicare.',
      cover: 'Trascina sopra la parte privata: diventa nera e non viene mandata.'
    },
    undo: 'Annulla l’ultimo segno',
    done: 'Fatto',
    failed: 'Non riesco a disegnare su questa foto.',
    /** The start of the request, written in an empty message. */
    ask: 'Guarda il punto segnato in rosso: '
  },
  windowPhoto: {
    item: 'Fotografa una finestra…',
    title: 'Quale finestra?',
    note: 'Una foto sola, di quella finestra, va nel messaggio. Il modello la guarda e spiega: non clicca mai.',
    /** @param where Service that would receive the photo. */
    online: (where: string) => `Con questo modello la foto va online: ${where}.`,
    looking: 'Cerco le finestre aperte…',
    none: 'Non vedo altre finestre aperte. Aprine una e riprova.',
    failed: 'Non riesco a vedere le finestre aperte.',
    gone: 'Quella finestra non c’è più. Scegline un’altra.',
    denied:
      'macOS chiede il tuo permesso per mostrare a Fioca le altre finestre: accendila in Privacy e sicurezza › Registrazione schermo, poi chiudi e riapri Fioca.',
    settings: 'Apri le Impostazioni di Sistema',
    again: 'Riprova',
    /** The start of the request, written in an empty message; the person completes it. */
    ask: 'In questa finestra, dove clicco per '
  },
  iphoneVuoto: 'Dall’iPhone non è arrivato niente.',
  modalita: 'Modalità',
  modi: {
    chat: { nome: 'Chat', corto: 'Chat', aiuto: 'Domande e risposte' },
    digest: { nome: 'Digest notizie', corto: 'Digest', aiuto: 'Rassegna di notizie' },
    recap: { nome: 'Recap', corto: 'Recap', aiuto: 'Riassunto di un periodo' },
    analisi: { nome: 'Analisi', corto: 'Analisi', aiuto: 'Confronto tra fonti' }
  },
  modello: 'Modello',
  nessuno: 'Nessuno',
  nessunModello: 'Nessun modello',
  web: { nome: 'Ricerca web', corto: 'Web', aiuto: 'Cerca sul web e legge le pagine utili' },
  ragiona: { nome: 'Ragionamento', corto: 'Ragiona', aiuto: 'Il modello ragiona prima di rispondere. È più lento' },
  piano: { nome: 'Piano prima', corto: 'Piano', aiuto: 'Il modello scrive i passi e parte solo dopo il tuo sì' },
  pianoCoding: {
    nome: 'Plan: solo leggere e pianificare',
    corto: 'Plan',
    aiuto: 'Il modello legge il codice e scrive un piano, senza cambiare niente. Dici «Vai» quando vuoi che lo esegua'
  },
  detta: { nome: 'Detta', aiuto: 'Scrive quello che dici, in italiano' },
  ferma: { nome: 'Ferma dettatura', aiuto: 'Tocca per fermare' },
  interrompi: 'Interrompi',
  invia: 'Invia',
  restaQui: 'Resta su questo computer',
  /** @param model The model coming into memory while the message is written. */
  loadingModel: (model: string) => `Carico «${model}»…`,
  restaACasa: 'Resta sul computer di casa',
  /**
   * Says the questions leave the computer.
   * @param dove Name of the external service.
   */
  temporanea: 'Temporanea · non si salva',
  vaOnline: (dove: string) => `Va online: ${dove}`,
  /** @param where Address of the other computer at home. */
  staysAtHome: (where: string) => `Resta nella rete di casa: ${where}`,
  ricercheEscono: 'le ricerche web escono',
  /**
   * How full the context is.
   * @param percento From 0 to 100.
   */
  contesto: (percento: number) => `contesto ${percento}%`,
  /** The sheet that opens from the context percentage. */
  contestoFoglio: {
    title: 'Dove va il contesto',
    base: 'Istruzioni e strumenti (circa)',
    chat: 'Chat e documenti',
    free: 'Libero',
    /** @param percento Share at which Fioca offers to summarise. */
    compact: (percento: number) => `Oltre il ${percento}% Fioca propone di riassumere la chat.`
  },
  comeSiScrive: 'le ricerche web escono su internet · Invio invia, Maiusc+Invio va a capo',
  /** The same line in a coding chat, which never searches the web. */
  comeSiScriveCodice: 'Invio invia, Maiusc+Invio va a capo',
  /** The button under an attached document, and the request it sends. */
  linkAction: {
    summary: { button: 'Riassumi', request: (link: string) => `Riassumi questa pagina in poche righe: ${link}` },
    keyPoints: {
      button: 'Punti chiave',
      request: (link: string) => `Dammi i punti chiave di questa pagina, in un elenco breve: ${link}`
    }
  },
  readDocument: (name: string) => `Leggi ${name}`,
  copyDocument: 'Copia il testo',
  documentAction: {
    sum: { button: 'Somma', request: 'Somma gli importi di questo documento e dimmi il totale.' },
    dates: {
      button: 'Scadenze',
      request:
        'Quali scadenze, rinnovi e termini di disdetta ci sono in questo documento? Dammi le date. Se c’è un preavviso di disdetta, calcola l’ultimo giorno utile e proponi il promemoria.'
    },
    contract: { button: 'Controlla il contratto', request: 'Controlla questo contratto.' },
    minutes: {
      button: 'Decisioni e compiti',
      request: 'Riassumi questa riunione, con le decisioni e le cose da fare.'
    },
    todo: { button: 'Cosa devo fare?', request: 'Cosa devo fare dopo aver letto questo documento, ed entro quando?' },
    reply: { button: 'Rispondi', request: 'Rispondi a questa mail.' },
    quotes: { button: 'Confronta i preventivi', request: 'Confronta questi preventivi.' },
    recurring: {
      button: 'Spese che tornano',
      request: 'Quali spese tornano in questo estratto conto, e quanto mi costano in un anno?'
    },
    voiceReply: { button: 'Rispondi', request: 'Rispondi a questo vocale.' },
    voice: {
      button: 'Riassumi',
      request: 'Riassumi in poche righe, in ordine, e dimmi se devo rispondere o fare qualcosa.'
    }
  }
}

export const allegati = {
  /** The lines written from an e-invoice. */
  invoice: {
    title: (number: string, date: string) => `Fattura elettronica n. ${number} del ${date}`,
    creditNote: (number: string, date: string) => `Nota di credito (soldi a tuo favore) n. ${number} del ${date}`,
    supplier: 'Fornitore',
    customer: 'Cliente',
    vatNumber: 'P.IVA',
    lines: 'Righe',
    taxable: 'Imponibile',
    vat: 'IVA',
    total: 'Totale',
    due: 'Da pagare entro il'
  },
  /** The line names written from a saved e-mail. */
  email: { from: 'Da', to: 'A', cc: 'Cc', date: 'Data', subject: 'Oggetto' },
  soloQuattro: 'Puoi allegare quattro documenti.',
  unaFoto: 'Puoi allegare al massimo 4 foto.',
  documentoIlleggibile: 'Questo documento non si legge.',
  documentoPesante: 'Il documento è troppo pesante.',
  senzaTesto: 'In questo file non c’è testo da leggere.',
  pdfScansione: 'Questo PDF è una scansione: l’ho allegato come foto delle pagine (al massimo 4).',
  pdfLocked: 'Il PDF ha una password: senza, non posso leggerlo.',
  pdfIlleggibile: 'Questo PDF non si legge. Se è una scansione, serve una foto della pagina.',
  soloTesto: 'Usa un PDF, un file Word o Excel, un file audio o un file di testo.',
  /** Voice notes, such as those of WhatsApp. ! `group` is recognised by `isVoiceNoteName`, in every language. */
  voiceNotes: {
    /** The language of the dates. */
    locale: 'it-IT',
    one: 'Vocale',
    numbered: (index: number, total: number) => `Vocale ${index} di ${total}`,
    group: (count: number) => `${count} vocali`,
    unread: '[Questo vocale non si legge.]',
    tooMany: (max: number) => `Al massimo ${max} vocali insieme.`,
    busy: 'Il computer sta già trascrivendo un vocale. Riprova tra poco.',
    tooLong: 'Questo vocale è troppo lungo per il telefono: allegalo dal computer.'
  },
  riassumiAudio: 'Riassumi questa registrazione, con le decisioni e le cose da fare.',
  audioIlleggibile:
    'Questo file audio non si legge qui. Sul Mac serve il riconoscimento vocale italiano (Impostazioni di Sistema › Tastiera › Dettatura); su Windows accendi «Vocali e riunioni in testo» in Impostazioni › Generali.',
  protectedBook: 'Questo libro ha una protezione: Fioca legge solo gli ePub senza.',
  officeUnreadable: 'Questo file non si legge. Forse ha una password o è rovinato.',
  oldOffice: 'I vecchi .doc e .xls si leggono solo dal computer: salvalo come .docx o .xlsx.',
  scegliFoto: 'Scegli una foto.',
  fotoPesante: 'La foto è troppo pesante.',
  fotoIlleggibile: 'Questa foto non si legge.'
}

export const dettatura = {
  /** Language code the browser listens in. */
  codice: 'it-IT',
  assente: 'La dettatura non è disponibile qui. Usa il microfono della tastiera del telefono.',
  bloccato: 'Il microfono è bloccato. Consenti l’uso nelle impostazioni del browser.',
  usaWindows: 'Qui il microfono non funziona: usa la dettatura di Windows (tasto Windows + H).',
  usaMac: 'Qui il microfono non funziona: usa la dettatura di macOS (Impostazioni di Sistema › Tastiera › Dettatura).',
  nonPartita: 'La dettatura non è partita.',
  inArrivo:
    'La dettatura non è ancora abilitata da telefono: ci stiamo lavorando. Per ora usa il microfono della tastiera.',
  tidy: 'Sistema',
  tidying: 'Sistemo…',
  tidyBefore: 'Come l’hai detto',
  tidyAfter: 'Sistemato',
  tidyUse: 'Usa il testo sistemato',
  tidyKeep: 'Lascia com’era',
  tidyFailed: 'Non sono riuscito a sistemare il testo. Resta com’era.'
}

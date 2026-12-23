import type { Testi } from '../it'

export const casella: Testi['casella'] = {
  /** The phone's button for mode, model and switches. */
  controls: 'How the message is sent',
  messaggio: 'Message',
  chiedi: 'Ask something',
  inAttesa: 'Waiting for Ollama: the message leaves by itself as soon as it answers.',
  inAttesaServer: 'Waiting for the server: the message leaves by itself as soon as it answers.',
  inAttesaRemoto: 'Waiting for the home computer: keep this page open, the message leaves by itself.',
  inCoda: 'Queued: the message leaves as soon as the answer is done.',
  annullaAttesa: 'Cancel',
  fotoAllegata: 'Attached photo',
  togliFoto: 'Remove the photo',
  leggiTesto: 'Read the text in the photo',
  nessunTesto: 'No text found in the photo',
  contaFoto: (current: number, max: number) => `${current} of ${max} photos`,
  /**
   * Label of the button removing an attachment.
   * @param nome File name.
   */
  togli: (nome: string) => `Remove ${nome}`,
  paginaPersa: 'I no longer remember the text of the page read earlier.',
  paginePerse: 'I no longer remember the text of some pages read earlier.',
  rileggi: 'Read it again',
  rileggiTutte: 'Read them again',
  vaBene: 'Keep going',
  /**
   * Request put before the draft to read a page again.
   * @param nome Titles or addresses of the pages, separated by semicolons.
   */
  chiediRilettura: (nome: string) => `Read again before answering: ${nome}.`,
  calendarioConWeb: 'With Web on I cannot read the Calendar. Turn it off for this question.',
  promemoriaConWeb: 'With Web on I cannot read the reminders. Turn it off for this question.',
  spegniWeb: 'Turn Web off',
  accorciato: 'shortened',
  aParti: 'read in parts',
  allega: 'Attach',
  foto: 'Photo',
  documento: 'Document',
  daIphone: 'From iPhone (photo or scan)',
  photoMark: {
    open: 'Mark the photo',
    title: 'Mark the photo',
    area: 'The photo: drag to draw on it',
    tools: { circle: 'Circle', arrow: 'Arrow', cover: 'Cover' },
    hints: {
      circle: 'Drag around what you want to show.',
      arrow: 'Drag to the point you mean.',
      cover: 'Drag over the private part: it turns black and is not sent.'
    },
    undo: 'Take back the last mark',
    done: 'Done',
    failed: 'This photo cannot be drawn on.',
    ask: 'Look at the point marked in red: '
  },
  windowPhoto: {
    item: 'Photograph a window…',
    title: 'Which window?',
    note: 'One picture, of that window only, goes in the message. The model looks at it and explains: it never clicks.',
    online: (where) => `With this model the picture goes online: ${where}.`,
    looking: 'Looking for the open windows…',
    none: 'I see no other open windows. Open one and try again.',
    failed: 'I cannot see the open windows.',
    gone: 'That window is gone. Pick another one.',
    denied:
      'macOS wants your permission to show Fioca the other windows: turn it on in Privacy & Security › Screen Recording, then quit and reopen Fioca.',
    settings: 'Open System Settings',
    again: 'Try again',
    ask: 'In this window, where do I click to '
  },
  iphoneVuoto: 'Nothing came from the iPhone.',
  modalita: 'Mode',
  modi: {
    chat: { nome: 'Chat', corto: 'Chat', aiuto: 'Questions and answers' },
    digest: { nome: 'News digest', corto: 'Digest', aiuto: 'A round-up of the news' },
    recap: { nome: 'Recap', corto: 'Recap', aiuto: 'Summary of a period' },
    analisi: { nome: 'Analysis', corto: 'Analysis', aiuto: 'Compares sources' }
  },
  modello: 'Model',
  nessuno: 'None',
  nessunModello: 'No model',
  web: { nome: 'Web search', corto: 'Web', aiuto: 'Searches the web and reads the useful pages' },
  ragiona: { nome: 'Reasoning', corto: 'Think', aiuto: 'The model thinks before answering. It is slower' },
  piano: { nome: 'Plan first', corto: 'Plan', aiuto: 'The model writes the steps and starts only after your yes' },
  pianoCoding: {
    nome: 'Plan: only read and plan',
    corto: 'Plan',
    aiuto: 'The model reads the code and writes a plan, changing nothing. Say “Go” when you want it carried out'
  },
  detta: { nome: 'Dictate', aiuto: 'Types what you say, in English' },
  ferma: { nome: 'Stop dictation', aiuto: 'Tap to stop' },
  interrompi: 'Stop',
  invia: 'Send',
  restaQui: 'Stays on this computer',
  loadingModel: (model: string) => `Loading “${model}”…`,
  restaACasa: 'Stays on your home computer',
  /**
   * Says the questions leave the computer.
   * @param dove Name of the external service.
   */
  temporanea: 'Temporary · not saved',
  vaOnline: (dove: string) => `Goes online: ${dove}`,
  /** @param where Address of the other computer at home. */
  staysAtHome: (where: string) => `Stays on your home network: ${where}`,
  ricercheEscono: 'web searches go out',
  /**
   * How full the context is.
   * @param percento From 0 to 100.
   */
  contesto: (percento: number) => `context ${percento}%`,
  contestoFoglio: {
    title: 'Where the context goes',
    base: 'Instructions and tools (about)',
    chat: 'Chat and documents',
    free: 'Free',
    compact: (percento: number) => `Past ${percento}% Fioca offers to summarise the chat.`
  },
  comeSiScrive: 'web searches go out to the internet · Enter sends, Shift+Enter for a new line',
  comeSiScriveCodice: 'Enter sends, Shift+Enter for a new line',
  linkAction: {
    summary: { button: 'Summarise', request: (link) => `Summarise this page in a few lines: ${link}` },
    keyPoints: {
      button: 'Key points',
      request: (link) => `Give me the key points of this page, in a short list: ${link}`
    }
  },
  readDocument: (name: string) => `Read ${name}`,
  copyDocument: 'Copy the text',
  documentAction: {
    sum: { button: 'Add up', request: 'Add up the amounts in this document and tell me the total.' },
    dates: {
      button: 'Deadlines',
      request:
        'What deadlines, renewals and notice periods are in this document? Give me the dates. If there is a notice period, work out the last day to cancel and propose the reminder.'
    },
    contract: { button: 'Check the contract', request: 'Check this contract.' },
    minutes: {
      button: 'Decisions and tasks',
      request: 'Summarize this meeting, with the decisions and what has to be done.'
    },
    todo: { button: 'What do I do?', request: 'What do I have to do after reading this document, and by when?' },
    reply: { button: 'Reply', request: 'Reply to this mail.' },
    quotes: { button: 'Compare the quotes', request: 'Compare these quotes.' },
    recurring: {
      button: 'Charges that come back',
      request: 'Which charges come back in this statement, and how much do they cost me in a year?'
    },
    voiceReply: { button: 'Reply', request: 'Reply to this voice note.' },
    voice: {
      button: 'Sum up',
      request: 'Sum it up in a few lines, in order, and tell me if I have to reply or do something.'
    }
  }
}

export const allegati: Testi['allegati'] = {
  invoice: {
    title: (number: string, date: string) => `E-invoice no. ${number} of ${date}`,
    creditNote: (number: string, date: string) => `Credit note (money owed to you) no. ${number} of ${date}`,
    supplier: 'Supplier',
    customer: 'Customer',
    vatNumber: 'VAT no.',
    lines: 'Lines',
    taxable: 'Taxable amount',
    vat: 'VAT',
    total: 'Total',
    due: 'To pay by'
  },
  email: { from: 'From', to: 'To', cc: 'Cc', date: 'Date', subject: 'Subject' },
  soloQuattro: 'You can attach four documents.',
  unaFoto: 'You can attach up to 4 photos.',
  documentoIlleggibile: 'This document can’t be read.',
  documentoPesante: 'The document is too large.',
  senzaTesto: 'There is no text to read in this file.',
  pdfScansione: 'This PDF is a scan: I attached it as photos of the pages (up to 4).',
  pdfLocked: 'The PDF has a password: without it I can’t read it.',
  pdfIlleggibile: 'This PDF can’t be read. If it is a scan, attach a photo of the page.',
  soloTesto: 'Use a PDF, a Word or Excel file, an audio file or a text file.',
  voiceNotes: {
    locale: 'en-GB',
    one: 'Voice note',
    numbered: (index: number, total: number) => `Voice note ${index} of ${total}`,
    group: (count: number) => `${count} voice notes`,
    unread: '[This voice note cannot be read.]',
    tooMany: (max: number) => `At most ${max} voice notes together.`,
    busy: 'The computer is already transcribing a voice note. Try again shortly.',
    tooLong: 'This voice note is too long for the phone: attach it from the computer.'
  },
  riassumiAudio: 'Summarize this recording, with the decisions and what has to be done.',
  audioIlleggibile:
    'This audio file can’t be read here. On a Mac it needs the speech model (System Settings › Keyboard › Dictation); on Windows turn on “Voice notes and meetings to text” in Settings › General.',
  protectedBook: 'This book is protected: Fioca only reads ePubs that are not.',
  officeUnreadable: 'This file can’t be read. It may have a password or be damaged.',
  oldOffice: 'Old .doc and .xls files are read on the computer only: save it as .docx or .xlsx.',
  scegliFoto: 'Choose a photo.',
  fotoPesante: 'The photo is too large.',
  fotoIlleggibile: 'This photo can’t be read.'
}

export const dettatura: Testi['dettatura'] = {
  codice: 'en-US',
  assente: 'Dictation is not available here. Use the microphone on the phone keyboard.',
  bloccato: 'The microphone is blocked. Allow it in your browser settings.',
  usaWindows: 'The microphone doesn’t work here: use Windows dictation (Windows key + H).',
  usaMac: 'The microphone doesn’t work here: use macOS dictation (System Settings › Keyboard › Dictation).',
  nonPartita: 'Dictation did not start.',
  inArrivo:
    'Dictation is not yet enabled on the phone: we are working on it. For now use the microphone on the keyboard.',
  tidy: 'Tidy up',
  tidying: 'Tidying…',
  tidyBefore: 'As you said it',
  tidyAfter: 'Tidied',
  tidyUse: 'Use the tidied text',
  tidyKeep: 'Keep it as it was',
  tidyFailed: 'I could not tidy the text. It stays as it was.'
}

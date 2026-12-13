// Texts of the first start: the checklist and the first things to try.
export const setup = {
  close: 'Chiudi',
  title: 'Prepariamo Fioca',
  checking: 'Controllo…',
  allSet: 'È tutto a posto.',
  /** Subtitle of the checklist: rows done and rows left. */
  progress: (done: number, left: number) => `${done} ${done === 1 ? 'cosa' : 'cose'} a posto, ${left} da vedere`,
  recheck: 'Ricontrolla',
  start: 'Comincia a scrivere',
  status: { ok: 'A posto', manca: 'Da sistemare', lavoro: 'In corso', attesa: 'Non ancora fatto' },
  serverUp: 'Il server del modello risponde',
  ollamaUp: 'Ollama è acceso',
  ollamaWhat: 'È il programma che fa girare il modello.',
  serverDown: 'Il server del modello non risponde',
  checkAddress: 'Controlla indirizzo e chiave nelle Impostazioni.',
  ollamaDown: 'Ollama non risponde',
  getOllamaText:
    'È il programma gratuito che fa girare il modello. Scaricalo, installalo, aprilo: questa riga si aggiorna da sola.',
  getOllama: 'Scarica Ollama',
  downloading: 'Scarico il modello',
  downloaded: (name: string, done: string, total: string) => `${name}: ${done} di ${total}`,
  beginning: (name: string) => `${name}: comincio…`,
  stop: 'Ferma',
  modelReady: 'Modello pronto',
  model: 'Modello',
  needsServer: 'Prima serve il server.',
  needsOllama: 'Prima serve Ollama.',
  chooseModel: 'Modello da scegliere',
  modelMissing: 'Manca il modello',
  notOnServer: (model: string) => `Il server non ha «${model}». Scegline uno qui sotto, o scrivilo nelle Impostazioni.`,
  /** Memory of the computer and of its video card, in whole GB. */
  computer: (memory: number, video: number) =>
    `Questo computer ha ${memory} GB di memoria${video ? ` e una scheda video da ${video} GB` : ''}`,
  suggestInstalled: (computer: string, model: string) => `${computer}: ti consiglio ${model}, che hai già.`,
  suggestDownload: (computer: string, model: string, size: string) =>
    `${computer}: ti consiglio ${model}, ${size} da scaricare.`,
  useThis: 'Usa questo',
  download: 'Scarica',
  orUseYours: 'Oppure usa quello che hai:',
  test: 'Prova di risposta',
  needsModel: 'Prima serve il modello.',
  waitingReply: 'Aspetto la risposta…',
  firstTimeSlow: 'La prima volta può metterci un minuto.',
  testPassed: 'Prova riuscita',
  testReply: (seconds: number, reply: string) => `${seconds} ${seconds === 1 ? 'secondo' : 'secondi'}. «${reply}»`,
  testFailed: 'La prova non è riuscita',
  again: 'Riprova',
  testWhat: 'Controlla che il modello risponda davvero.',
  runTest: 'Prova',
  preparingWeb: 'Preparo la ricerca web…',
  fewMinutes: 'Può volerci un paio di minuti.',
  webReady: 'Ricerca web pronta',
  webWhat: 'Il modello può cercare notizie e fatti di oggi.',
  web: 'Ricerca web',
  needsPython: 'Facoltativa. Serve Python 3.10 o più recente: installalo, poi premi Ricontrolla.',
  getPython: 'Scarica Python',
  needsLibrary: 'Python c’è, manca la libreria per cercare. La scarico in una cartella a parte.',
  prepare: 'Prepara',
  phoneSeen: 'Un dispositivo si è collegato',
  phone: 'Telefono',
  phoneSeenText: 'Fioca si usa anche da lì.',
  phoneText: 'Facoltativo: usa Fioca dal telefono, sulla stessa Wi-Fi.',
  closeSteps: 'Chiudi i passi',
  connect: 'Collega',
  whyTitle: 'Perché non funziona?',
  /** How many things the row lists. */
  whySome: (count: number) => (count === 1 ? 'Una cosa da sistemare.' : `${count} cose da sistemare.`),
  whyServer: 'Apri Ollama e lascia quella finestra aperta.',
  whyServerOther: 'Il server del modello non risponde. Controlla indirizzo e chiave nelle Impostazioni.',
  whyNetworkClosed: 'Il telefono non entra: in Impostazioni, spegni «Solo questo computer».',
  whyNetworkMissing: 'Non trovo un indirizzo sulla rete di casa. Controlla il Wi-Fi.',
  whyPython: 'Manca Python, e senza non si cerca sul web. Scaricalo, poi qui premi Prepara la ricerca.',
  whyCalendar:
    'Il Mac non lascia leggere il Calendario. In Impostazioni di sistema, Privacy e sicurezza, Calendario, accendi Fioca.',
  whyReminders:
    'Il Mac non lascia leggere i Promemoria. In Impostazioni di sistema, Privacy e sicurezza, Promemoria, accendi Fioca.',
  whyCalendarAddress: 'Manca l’indirizzo del calendario. In Impostazioni › Strumenti, incollalo.',
  whyOpen: 'Apri Impostazioni'
}

export const tries = {
  title: 'Prime prove',
  progress: (done: number, total: number) => `${done} di ${total} fatte`,
  done: 'Fatta',
  todo: 'Da fare',
  showSteps: 'Mostra i passi',
  run: 'Prova',
  how: '«Prova» scrive la richiesta nel riquadro. Il segno compare quando arriva la risposta.',
  checkSetup: 'Controlla i collegamenti',
  guide: 'Guida completa',
  // `richiesta` ends up in the message box, `aiuto` says what to do by hand.
  list: {
    domanda: {
      titolo: 'Fai una domanda',
      richiesta: 'Spiegami in tre righe cos’è un modello di intelligenza artificiale.'
    },
    web: {
      titolo: 'Cerca una notizia sul web',
      richiesta: 'Che notizie ci sono oggi in Italia? Dammi tre punti con le fonti.'
    },
    foto: {
      titolo: 'Allega una foto',
      richiesta: 'Cosa vedi in questa foto?',
      aiuto: 'Premi + e scegli Foto, poi invia.'
    },
    documento: {
      titolo: 'Fai leggere un PDF',
      richiesta: 'Riassumi questo documento in cinque punti.',
      aiuto: 'Premi + e scegli Documento, poi invia.'
    },
    quaderno: {
      titolo: 'Salva una cosa da ricordare',
      aiuto: 'Nelle Impostazioni scrivi in «Cose da ricordare», poi Salva.'
    },
    telefono: { titolo: 'Metti Fioca sul telefono' }
  } satisfies Record<string, { titolo: string; richiesta?: string; aiuto?: string }>
}

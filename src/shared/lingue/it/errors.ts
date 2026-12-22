// What goes wrong, as said by the computer (and by the page when it cannot reach it).
export const errors = {
  // Answering
  busy: 'Il computer sta già rispondendo. Aspetta che finisca, oppure premi Stop.',
  conversationNotFound: 'Conversazione non trovata.',
  emptyMessage: 'Scrivi un messaggio, oppure allega una foto o un documento.',
  tooLong: 'Il testo è troppo lungo.',
  closedWhileWriting: 'Fioca si è chiusa mentre scriveva.',
  noReply: 'Il modello ha chiuso senza scrivere la risposta. Riprova, oppure spegni «Ragiona», se è acceso.',
  cannotReadInParts: 'Non riesco a leggere il documento a parti. Controlla che il modello risponda e riprova.',
  // Ollama. ! `ollamaDown` is the start of other lines: `offlineNotice` recognises it.
  ollamaDown: 'Ollama non è attivo',
  ollamaOff: 'Ollama non è attivo.',
  ollamaNotAtAddress: 'Ollama non è attivo su questo indirizzo.',
  trialBusy: 'Fioca sta già rispondendo o provando un modello: riprova tra poco.',
  trialOllamaOnly: 'La prova si fa con i modelli di Ollama.',
  ollamaCheckUrl: "Ollama non è attivo. Aprilo e controlla l'URL nelle impostazioni.",
  ollamaTimeout: 'Ollama non risponde in tempo.',
  /** @param status HTTP status. */
  ollamaTags: (status: number) => `Ollama ha risposto ${status} su /api/tags.`,
  /**
   * @param status HTTP status.
   * @param detail What Ollama said, may be empty.
   */
  ollamaAnswered: (status: number, detail: string) =>
    `Ollama ha risposto con un errore (${status}): ${detail || 'nessun dettaglio'}`,
  modelBlind: 'Questo modello non vede le foto. Scegline uno che le vede, o scrivi cosa c’è nella foto.',
  modelMissing:
    'Il modello non è installato in Ollama. Controlla il nome nel selettore, oppure scaricalo dal Terminale con ollama pull.',
  notEnoughMemory:
    'Ollama non ha abbastanza memoria per questo modello o per questo contesto. Chiudi le altre app, scegli un modello più piccolo, oppure nelle Impostazioni abbassa «Memoria della chat» (per esempio a 8192).',
  /** @param model Name of the model. */
  modelNotInstalled: (model: string) =>
    `Il modello «${model}» non risulta installato. Scaricalo con: ollama pull ${model}`,
  cannotUnload: 'Con un server in formato OpenAI la memoria non si libera da qui.',
  // A server in the OpenAI format
  serverSilent: 'Il server non risponde.',
  /** @param model Name of the model. */
  modelNotOnServer: (model: string) => `Il modello «${model}» non risulta su questo server.`,
  badKey: 'Il server ha rifiutato la chiave API.',
  badPath: 'Il server non ha questo percorso. L’URL di solito finisce con /v1.',
  noServer: 'Nessun server a questo indirizzo. Per LM Studio di solito è http://127.0.0.1:1234/v1.',
  noAddress: 'Manca l’indirizzo del server. Per LM Studio di solito è http://127.0.0.1:1234/v1.',
  serverTimeout: 'Il server non risponde in tempo.',
  /**
   * @param status HTTP status.
   * @param detail What the server said, may be empty.
   */
  serverContext: 'Il contesto del modello, sul server, non basta per questa richiesta.',
  serverAnswered: (status: number, detail: string) =>
    detail
      ? `Il server ha risposto con un errore (${status}): ${detail}`
      : `Il server ha risposto con un errore (${status}).`,
  // Web search. Read from the phone too: no paths of the computer.
  noPython: 'Python non trovato. Sul computer, apri Impostazioni › Modello e controlla «Python per la ricerca web».',
  noScript: 'Manca un file di Fioca per la ricerca web. Reinstallala.',
  noDdgs: 'Nel Python scelto manca la libreria ddgs. Nella guida di Fioca c’è come installarla.',
  pythonSilent: 'Lo script Python non ha restituito nulla.',
  pythonBadFormat: 'Lo script Python ha risposto in un formato non valido.',
  /** @param code Exit code. */
  pythonExit: (code: number | null) => `Python uscito con codice ${code}`,
  toolTimeout: 'Lo strumento ha impiegato troppo tempo ed è stato interrotto.',
  stopped: 'Interrotto.',
  searchOff: 'La ricerca web è spenta.',
  /** @param name What the model asked for. */
  unknownTool: (name: string) => `Strumento sconosciuto: ${name}`,
  // Summary of a chat
  noSummary: 'Il modello non ha scritto il riassunto. Controlla che risponda e riprova.',
  waitForReply: 'Aspetta che finisca la risposta.',
  alreadySummarising: 'Sto già riassumendo una chat.',
  needMessages: 'Servono almeno un paio di messaggi.',
  tooLittle: 'C’è poco da riassumere.',
  summaryStopped: 'Riassunto interrotto.',
  continueNeedsLocal:
    'Questa chat ha letture del Calendario, di una repo o di programmi esterni: con un modello online non si può continuare da qui.',
  cannotSummarise: 'Non riesco a riassumere adesso.',
  chatNotFound: 'Chat non trovata.',
  noteTooShort: 'Le note sono troppo corte per essere riordinate: servono almeno tre righe.',
  /** @param service Name of the online service. */
  noteOnline: (service: string) =>
    `Il modello di questa chat va online (${service}): le note restano sul computer, quindi non le riordino con quello.`,
  noteFailed: 'Il modello non ha risposto. Controlla che sia acceso e riprova.',
  chatChanged: 'Intanto la chat è cambiata. Riprova.',
  // Settings, copies and automations
  automationsNeedCode: 'Dal telefono le automazioni si cambiano solo con il codice d’accesso acceso.',
  restoreOnlyComputer: 'Una copia si rimette solo dal computer.',
  waitThenRetry: 'Aspetta che finisca la risposta, poi riprova.',
  saveThenOpen: 'Salva le impostazioni, poi apri il file.',
  fileWontOpen: 'Il file non si apre.',
  promptInvalid: 'Serve il testo (al massimo 8000 caratteri). Se le istruzioni sono già 100, prima toglierne una.',
  automationInvalid: 'Servono una richiesta, un’ora e almeno un giorno. Se sono già 20, prima toglierne una.',
  automationTooLong:
    'Un’automazione ha impiegato più di 45 minuti ed è stata fermata: quello che era già scritto resta nella chat.',
  folderNotHere: 'Questa automazione legge una cartella del computer: con un modello che non resta qui non parte.',
  automationBlank: 'Scrivi prima l’indirizzo della pagina al posto delle parentesi quadre.',
  automationGone: 'Questa automazione non c’è più.',
  unknownOperation: 'Operazione sconosciuta.',
  modelBusy: 'Una risposta è in corso: aspetta che finisca.',
  modelDeleteFailed: (status: number) => `Ollama non ha eliminato il modello (errore ${status}).`,
  modelNotHere: 'I modelli di questo server non sono su questo computer.',
  modelInUse: 'È il modello delle chat nuove: scegline un altro prima di eliminarlo.',
  notABackup: 'Questo file non è una copia di Fioca.',
  tooManyChats: 'La copia ha troppe chat.',
  cannotSaveFirst: 'Non riesco a salvare le chat di adesso, quindi non le sostituisco.',
  /** @param gigabytes Already written the way the language writes numbers. */
  noSpace: (gigabytes: string) => `Sul disco non c’è abbastanza spazio. Libera almeno ${gigabytes} GB e riprova.`,
  // The server for the other devices
  tooLarge: 'Richiesta troppo grande',
  notOnThisAddress: 'Pagina non presente su questo indirizzo.',
  fileNotFound: 'File non trovato.',
  badRequest: 'Richiesta non valida.',
  unknownPath: 'Percorso sconosciuto.',
  forbiddenAddress: 'Indirizzo non ammesso.',
  otherSite: 'Richiesta da un altro sito.',
  /** To whoever knocks at the door of the paired computers without a key. ! The same for every mistake. */
  notPaired: 'Questo computer non è associato.',
  needLink: 'Serve il link dal computer.',
  badMethod: 'Metodo non permesso.',
  /** @param port The port Fioca wanted. */
  portBusy: (port: number) => `La porta ${port} è occupata: gli altri dispositivi non si collegano.`,
  networkFailed: 'La rete non è partita: gli altri dispositivi non si collegano.',
  // Said by the page on the phone. ! `unreachable` starts `cannotReach`: see `saysUnreachable`.
  unreachable: 'Non raggiungo il computer',
  cannotReach: 'Non raggiungo il computer. Controlla che Fioca sia aperta e che siate sulla stessa rete.',
  needLinkFromSettings: 'Serve il link dalle Impostazioni sul computer.',
  computerFailed: 'Il computer ha risposto con un errore.',
  // The calculator
  sum: {
    comma: 'Usa il punto per i decimali e nessun separatore delle migliaia: 1.847,30 si scrive 1847.30.',
    percent: 'Scrivi le percentuali come moltiplicazioni: il 22% di 50 è 50*0.22, uno sconto del 15% è *0.85.',
    characters: 'Sono ammessi solo numeri, + - * / ^ e parentesi.',
    unknownName:
      'Funzioni ammesse: sqrt, abs, ln, log, log2, exp, round, floor, ceil, sin, cos, tan (angoli in radianti), rata e montante, media, mediana, devst, moda, percentile, somma, min e max, e le costanti pi ed e. Altre lettere non vanno.',
    divisionByZero: 'Divisione per zero.',
    loan: 'rata e montante: il capitale non è negativo, il tasso annuo (in percento) va da 0 a 100 e gli anni da 0 a 100; per la rata gli anni devono fare mesi interi.',
    arguments:
      'Questa funzione vuole un altro numero di valori: rata(capitale; tasso annuo; anni) e montante(capitale; tasso annuo; anni) ne vogliono tre, separati da punto e virgola; devst almeno due valori; percentile(p; valori…) un p da 0 a 100 e almeno un valore.',
    tooDeep: 'Troppe parentesi una dentro l’altra.',
    unclosed: 'Manca una parentesi chiusa.',
    incomplete: 'L’espressione non è completa.',
    missingOperator: 'Manca un’operazione tra due numeri, o c’è una parentesi in più.',
    empty: 'Manca l’espressione da calcolare.',
    tooLong: 'Espressione troppo lunga: dividila in più conti.',
    notANumber: 'Il risultato non è un numero: troppo grande o non definito.',
    rounded: 'Numero molto grande: le ultime cifre sono arrotondate.',
    /** @param values The values that come up as often, split by «;». */
    sharedMode: (values: string) => `La moda non è una sola: sono pari ${values}. Dillo nella risposta.`,
    noMode: 'Nessun valore si ripete: una moda non c’è. Dillo nella risposta.'
  }
}

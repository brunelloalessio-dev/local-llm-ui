// The Telegram bot: what it says in the chat, and the setting.
export const telegram = {
  /** Answer to /start. */
  hello:
    "Ciao! Scrivimi e ti rispondo con il modello che gira sul computer di casa. /nuova comincia una chat nuova; /stato dice se il modello risponde; /ultima rimanda l'ultima risposta.",
  newChat: 'Fatto: da qui in poi comincia una chat nuova.',
  statusOff: 'Il computer è acceso, ma il modello non risponde.',
  /** @param model The model loaded, if any. @param busy Whether a reply is in progress. */
  statusOn: (model: string, busy: boolean) =>
    `Il computer è acceso e il modello risponde${model ? ` (${model})` : ''}.${busy ? ' Sta già rispondendo a qualcuno.' : ''}`,
  noLast: "Non c'è ancora una risposta da rimandare.",
  busy: 'Il computer sta già rispondendo a qualcuno. Riprova tra poco.',
  /** An automation whose answer stays on the computer. @param title Its chat. */
  ready: (title: string) => `È pronta: ${title}. Si legge in Fioca.`,
  notHere:
    'Il modello di questa chat non resta sul computer: qui non rispondo, per non mandare i tuoi messaggi altrove.',
  failed: 'Non sono riuscito a rispondere. Riprova tra poco.',
  /** The chat title in the list, when the sender has a name. @param name The first name on Telegram. */
  chatTitle: (name: string) => (name ? `Telegram · ${name}` : 'Telegram'),
  askPhoto: 'Che cosa c’è in questa foto?',
  askDocument: 'Riassumi questo documento.',
  tooBig: 'Il file è troppo grande.',
  unknownFile: 'Questo tipo di file non lo so leggere: foto, vocali, PDF, Word, Excel o testo.',
  noText: 'In quel file non ho trovato testo da leggere.',
  noDownload: 'Non sono riuscito a scaricare il file. Riprova.',
  settings: {
    title: 'Bot Telegram',
    text: 'Legge anche foto, vocali, PDF, Word, Excel e testi. Scrivi a Fioca da Telegram. Il computer chiede lui i messaggi a Telegram, senza aprire porte. Risponde solo agli id che scrivi qui sotto, in una chat per persona, senza ricerca web e senza schede che agiscono.',
    tokenLabel: 'Token del bot',
    tokenNote: 'Lo dà @BotFather quando crei il bot. Resta su questo computer, cifrato.',
    usersLabel: 'Id ammessi',
    usersNote:
      'I numeri di chi può scrivere, separati da virgole (li dà @userinfobot). Senza id il bot non risponde a nessuno.',
    usersPlaceholder: '123456789, 987654321',
    resultsTitle: 'Manda anche le automazioni',
    resultsNote:
      'Il risultato arriva agli id ammessi. Se ha letto Calendario, promemoria, documenti, una cartella o strumenti esterni, arriva solo il titolo.',
    privacy:
      'Telegram vede ciò che scrivete: quelle conversazioni non restano soltanto sul computer. Il modello risponde solo se resta qui.'
  }
}

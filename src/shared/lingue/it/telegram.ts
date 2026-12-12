// The Telegram bot: what it says in the chat, and the setting.
export const telegram = {
  /** Answer to /start. */
  hello: 'Ciao! Scrivimi e ti rispondo con il modello che gira sul computer di casa. /nuova comincia una chat nuova.',
  newChat: 'Fatto: da qui in poi comincia una chat nuova.',
  busy: 'Il computer sta già rispondendo a qualcuno. Riprova tra poco.',
  notHere:
    'Il modello di questa chat non resta sul computer: qui non rispondo, per non mandare i tuoi messaggi altrove.',
  failed: 'Non sono riuscito a rispondere. Riprova tra poco.',
  /** The chat title in the list, when the sender has a name. @param name The first name on Telegram. */
  chatTitle: (name: string) => (name ? `Telegram · ${name}` : 'Telegram'),
  settings: {
    title: 'Bot Telegram',
    text: 'Scrivi a Fioca da Telegram. Il computer chiede lui i messaggi a Telegram, senza aprire porte. Risponde solo agli id che scrivi qui sotto, in una chat per persona, senza ricerca web e senza schede che agiscono.',
    tokenLabel: 'Token del bot',
    tokenNote: 'Lo dà @BotFather quando crei il bot. Resta su questo computer, cifrato.',
    usersLabel: 'Id ammessi',
    usersNote:
      'I numeri di chi può scrivere, separati da virgole (li dà @userinfobot). Senza id il bot non risponde a nessuno.',
    usersPlaceholder: '123456789, 987654321',
    privacy:
      'Telegram vede ciò che scrivete: quelle conversazioni non restano soltanto sul computer. Il modello risponde solo se resta qui.'
  }
}

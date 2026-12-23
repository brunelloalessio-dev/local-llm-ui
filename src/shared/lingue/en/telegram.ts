// The Telegram bot: what it says in the chat, and the setting.
export const telegram = {
  /** Answer to /start. */
  hello:
    'Hi! Write to me and I answer with the model running on the computer at home. /nuova starts a new chat; /stato says whether the model answers; /ultima sends the last answer again.',
  newChat: 'Done: from here on a new chat begins.',
  statusOff: 'The computer is on, but the model does not answer.',
  /** @param model The model loaded, if any. @param busy Whether a reply is in progress. */
  statusOn: (model: string, busy: boolean) =>
    `The computer is on and the model answers${model ? ` (${model})` : ''}.${busy ? ' It is already answering someone.' : ''}`,
  noLast: 'There is no answer to send again yet.',
  busy: 'The computer is already answering someone. Try again in a moment.',
  ready: (title: string) => `Ready: ${title}. Read it in Fioca.`,
  notHere:
    "This chat's model does not stay on the computer: I do not answer here, so your messages do not go elsewhere.",
  failed: 'I could not answer. Try again in a moment.',
  /** The chat title in the list, when the sender has a name. @param name The first name on Telegram. */
  chatTitle: (name: string) => (name ? `Telegram · ${name}` : 'Telegram'),
  askPhoto: 'What is in this photo?',
  askDocument: 'Summarise this document.',
  tooBig: 'The file is too big.',
  unknownFile: 'I cannot read this kind of file: photo, voice note, PDF, Word, Excel or text.',
  noText: 'I found no text to read in that file.',
  noDownload: 'I could not download the file. Try again.',
  settings: {
    title: 'Telegram bot',
    text: 'It also reads photos, voice notes, PDF, Word, Excel and text files. Write to Fioca from Telegram. The computer asks Telegram for the messages itself, so no port is opened. It answers only the ids you list below, in one chat per person, with no web search and no cards that act.',
    tokenLabel: 'Bot token',
    tokenNote: 'Given by @BotFather when you create the bot. It stays on this computer, encrypted.',
    usersLabel: 'Allowed ids',
    usersNote:
      'The numbers of who may write, separated by commas (@userinfobot gives them). With no ids the bot answers nobody.',
    usersPlaceholder: '123456789, 987654321',
    resultsTitle: 'Send automations too',
    resultsNote:
      'The result goes to the allowed ids. If it read the Calendar, reminders, documents, a folder or external tools, only the title is sent.',
    privacy:
      'Telegram sees what you write: those conversations do not stay only on the computer. The model answers only if it stays here.'
  }
}

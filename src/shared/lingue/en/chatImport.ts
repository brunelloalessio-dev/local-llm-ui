import type { Testi } from '../it'

export const chatImport: Testi['chatImport'] = {
  title: 'Import your chats',
  note: 'Exported your chats from ChatGPT or Claude? Pick the zip (or the conversations.json file): the chats go into the project “Importate” (Imported), where you search them like the others. Everything is read on this computer and chats already imported are not repeated.',
  button: 'Import…',
  working: 'Reading the chats…',
  pick: 'Pick the zip of the export',
  filter: 'Chat export',
  project: 'Imported',
  source: (name) => (name === 'chatgpt' ? 'ChatGPT' : 'Claude'),
  done: (service, added) =>
    added === 0
      ? `Nothing new from ${service}.`
      : `From ${service}: ${added === 1 ? '1 chat added' : `${added} chats added`} to the project “Imported”.`,
  already: (count) => `${count === 1 ? '1 was' : `${count} were`} already imported.`,
  expired: (count, days) =>
    `${count === 1 ? '1 chat was' : `${count} chats were`} left out: older than the ${days} days Fioca keeps chats (Settings › Data).`,
  unknown: 'This file does not look like an export from ChatGPT or Claude: I look for a conversations.json.',
  unreadable: 'I could not read the file: it is too big or damaged.',
  locked: 'The chats are locked: unlock them with the phrase first.',
  failed: 'I could not import the chats.'
}

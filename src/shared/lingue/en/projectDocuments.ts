import type { Testi } from '../it'

export const projectDocuments: Testi['projectDocuments'] = {
  title: (name) => `Documents of ${name}`,
  subtitle: 'Policies, contracts, price lists: the model searches them when a question needs it.',
  row: (count) => `Documents · ${count}`,
  menu: 'Documents…',
  empty: 'No documents yet. Add PDF, Word, Excel or text files.',
  add: 'Add documents…',
  adding: 'Reading the documents…',
  addFolder: 'Add a folder…',
  pickFolderTitle: 'Folder of documents for the project',
  readingFolder: (done, total) => `Reading ${done} of ${total}…`,
  folderDone: (stored, skipped) =>
    `${stored === 1 ? '1 file added' : `${stored} files added`}.${skipped ? ` ${skipped} skipped.` : ''}`,
  tooBig: (name) => `“${name}” is too big (over 20 MB).`,
  noRoom: (name) => `“${name}”: no room left in the project.`,
  otherKinds: (count) =>
    `${count === 1 ? '1 file' : `${count} files`} of a kind Fioca does not read (photos, audio, other).`,
  showSkipped: 'See what was skipped',
  addFromComputer: 'Documents are added from the computer that runs Fioca.',
  remove: (name) => `Remove “${name}”`,
  confirmRemove: (name) => `Remove “${name}” from the project documents?`,
  size: (chars, day) => `${chars.toLocaleString('en-GB')} characters · ${day}`,
  notInCopies:
    'Fioca keeps only the text, on this computer, encrypted if the chats are. It is not in the copies: keep the originals.',
  onlineModel: 'This project’s model is online: there it does not search the documents, which stay on the computer.',
  pickTitle: 'Documents for the project',
  pickFilter: 'Documents',
  noText: (name) => `“${name}” has no text to read (is it a scan?).`,
  unreadable: (name) => `“${name}” cannot be opened.`,
  tooLong: (name) => `“${name}” is too long: I keep its beginning.`,
  full: (max) => `The project already has ${max} documents: remove some first.`,
  locked: 'The chats are locked: open them with the phrase first.',
  searchLabel: 'Search the documents',
  searchPlaceholder: 'A word from the documents',
  page: (page) => `Page ${page}`,
  noHits: (query) => `Nothing about “${query}”.`,
  searching: 'Searching the project documents…',
  searched: (query) => `I searched the documents: ${query}`,
  goWithProject: (count) => (count === 1 ? ' Its document is deleted too.' : ` Its ${count} documents are deleted too.`)
}

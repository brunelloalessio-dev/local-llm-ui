import type { Testi } from '../it'

export const translate: Testi['translate'] = {
  item: 'Translate a document…',
  title: 'Translate a document',
  subtitle: 'A whole Word file or PDF. It stays on this computer.',
  pick: 'Choose the file…',
  another: 'Another file…',
  pickTitle: 'Which document should I translate?',
  pickFilter: 'Word and PDF',
  saveTitle: 'Save the translation',
  into: 'Translate into',
  start: 'Translate',
  again: 'Go on',
  stop: 'Stop',
  save: 'Save Word…',
  saved: 'Saved. The original has not changed.',
  notSaved: 'I could not save it. Try another name or another folder.',
  ready: (count) => `${count === 1 ? '1 paragraph' : `${count} paragraphs`} to translate.`,
  progress: (done, total) => `${done} of ${total} paragraphs`,
  halfway: 'It goes on from here, even after closing Fioca.',
  background: 'You can close this sheet: it goes on by itself, and the answers of the chat come first.',
  fine: 'Numbers, dates and names match, and no paragraph is missing.',
  doubtful: (count) => (count === 1 ? '1 paragraph to check' : `${count} paragraphs to check`),
  unread: (count) =>
    count === 1
      ? 'One page is only a picture and cannot be read: it is not in the translation.'
      : `${count} pages are only pictures and cannot be read: they are not in the translation.`,
  more: (count) => `And ${count} more.`,
  why: {
    missing: 'Not translated: the original stays',
    same: 'Left as it was',
    numbers: 'Different numbers or dates',
    names: 'A name has changed'
  },
  pdfNote: 'From a PDF Fioca rebuilds titles, lists and tables; pictures and page layout do not come through.',
  problems: {
    unreadable: 'This file cannot be opened.',
    noText: 'I find no text to translate.',
    tooLong: 'It is too long: split it into more files.',
    locked: 'The PDF has a password: without it I can’t read it.',
    online: 'The model in use is online: documents need a model that stays on this computer.',
    model: 'The model does not answer. What is already translated stays: press Go on.'
  }
}

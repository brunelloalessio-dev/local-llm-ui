// The PDF card: joining, dividing, taking out and turning pages, filling a form.
import type { Testi } from '../it'

export const pdf: Testi['pdf'] = {
  gone: 'This card is gone.',
  failed: 'The PDF could not be written.',
  missing: 'The original PDF is no longer where it was: attach it again.',
  original: 'Choose another name: the original PDF is never written over.',
  password: 'The PDF is protected by a password.',
  title: {
    unisci: (files) => `Join ${files} PDFs`,
    estrai: () => 'Take out pages',
    ruota: () => 'Turn pages',
    dividi: () => 'Divide the PDF',
    compila: () => 'Fill in the form'
  },
  pages: (count) => (count === 1 ? '1 page' : `${count} pages`),
  files: (count) => `${count} files`,
  suffix: { unisci: 'joined', estrai: 'pages', ruota: 'turned', dividi: 'parts', compila: 'filled' },
  hint: 'Tap a page to turn it or take it out.',
  page: (page, file) => `Page ${page} of ${file}`,
  removed: 'out',
  turn: 'Turn',
  remove: 'Take out',
  putBack: 'Put back',
  part: (part) => `File ${part}`,
  signed: 'The PDF is signed: the copy loses the digital signature.',
  flattened: 'There is a form: in the new PDF it can be read, but no longer filled in.',
  otherFields: (count) => (count === 1 ? 'One other field' : `${count} other fields`),
  empty: '(empty)',
  save: 'Save PDF…',
  saveParts: 'Save the PDFs…',
  saveTitle: 'Save the PDF',
  folderTitle: 'Where to put the PDFs',
  no: 'No',
  saved: (name) => `PDF saved: ${name}`,
  savedParts: (name) => `PDFs saved in ${name}`,
  dropped: 'PDF not saved.',
  onlyComputer: 'It is saved from the Fioca window, on the computer.',
  noPreview: 'The pages cannot be shown here, but the PDF can still be saved.'
}

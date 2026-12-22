// The PDF card: joining, dividing, taking out and turning pages, filling a form.
export const pdf = {
  gone: 'Questa scheda non c’è più.',
  failed: 'Non è riuscito a scrivere il PDF.',
  missing: 'Il PDF originale non è più dov’era: allegalo di nuovo.',
  original: 'Scegli un altro nome: il PDF originale non si sovrascrive.',
  password: 'Il PDF è protetto da password.',
  title: {
    /** @param files How many PDFs. */
    unisci: (files: number) => `Unisci ${files} PDF`,
    estrai: () => 'Estrai pagine',
    ruota: () => 'Ruota pagine',
    dividi: () => 'Dividi il PDF',
    compila: () => 'Compila il modulo'
  },
  /** @param count How many pages. */
  pages: (count: number) => (count === 1 ? '1 pagina' : `${count} pagine`),
  /** @param count How many files. */
  files: (count: number) => `${count} file`,
  /** The word added to the name of the new file. */
  suffix: { unisci: 'unito', estrai: 'pagine', ruota: 'ruotato', dividi: 'parti', compila: 'compilato' },
  hint: 'Tocca una pagina per girarla o toglierla.',
  /** @param page The page. @param file The file it comes from. */
  page: (page: number, file: string) => `Pagina ${page} di ${file}`,
  removed: 'tolta',
  turn: 'Gira',
  remove: 'Togli',
  putBack: 'Rimetti',
  /** @param part The file, from 1. */
  part: (part: number) => `File ${part}`,
  signed: 'Il PDF è firmato: la copia perde la firma digitale.',
  flattened: 'C’è un modulo: nel PDF nuovo si legge, ma non si può più compilare.',
  /** @param count How many other fields. */
  otherFields: (count: number) => (count === 1 ? 'Un altro campo' : `Altri ${count} campi`),
  empty: '(vuoto)',
  save: 'Salva PDF…',
  saveParts: 'Salva i PDF…',
  saveTitle: 'Salva il PDF',
  folderTitle: 'Dove metto i PDF',
  no: 'No',
  /** @param name The file or folder it was saved as. */
  saved: (name: string) => `PDF salvato: ${name}`,
  /** @param name The folder. */
  savedParts: (name: string) => `PDF salvati in ${name}`,
  dropped: 'PDF non salvato.',
  onlyComputer: 'Si salva dalla finestra di Fioca, sul computer.',
  noPreview: 'Le pagine non si vedono qui, ma il PDF si può salvare lo stesso.'
}

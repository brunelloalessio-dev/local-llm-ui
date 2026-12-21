// The PDF card: joining, dividing, taking out and turning pages, filling a form, signing and numbering.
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
    compila: () => 'Compila il modulo',
    firma: () => 'Firma il PDF',
    numera: () => 'Numeri di pagina'
  },
  /** The title when only photos are joined. */
  photosTitle: 'Foto in PDF',
  /** @param number Which photo of the chat, from 1. */
  photo: (number: number) => `Foto ${number}`,
  /** @param count How many pages. */
  pages: (count: number) => (count === 1 ? '1 pagina' : `${count} pagine`),
  /** @param count How many files. */
  files: (count: number) => `${count} file`,
  /** The word added to the name of the new file. */
  suffix: {
    unisci: 'unito',
    estrai: 'pagine',
    ruota: 'ruotato',
    dividi: 'parti',
    compila: 'compilato',
    firma: 'firmato',
    numera: 'numerato'
  },
  numbers: {
    label: 'Numeri di pagina',
    none: 'Senza numeri',
    center: 'Numeri al centro',
    right: 'Numeri a destra'
  },
  sign: {
    put: 'Metti la firma',
    change: 'Cambia la firma',
    /** @param pages The pages signed, as they are written: «3» or «1, 3». */
    on: (pages: string) => `Firma a pagina ${pages}`,
    title: 'Firma',
    pad: 'Disegna qui la firma',
    padHint: 'Con il mouse o con il trackpad, tenendo premuto.',
    clear: 'Cancella',
    fromPhoto: 'Da foto',
    noInk: 'In questa foto non trovo una firma: serve scura, su un foglio bianco.',
    use: 'Usa questa firma',
    keep: 'Tienila per la prossima volta, solo su questo computer',
    notKept: 'La firma vale per questo PDF, ma il computer non riesce a tenerla.',
    redo: 'Rifai la firma',
    here: 'Metti anche qui',
    hereFirst: 'Metti qui',
    takeOff: 'Togli da qui',
    /** What the signature on the page is called, for screen readers. */
    box: 'La firma. Trascinala, o spostala con le frecce; più e meno la cambiano di misura.',
    resize: 'Cambia misura',
    drawing: 'È un disegno, non una firma digitale.'
  },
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

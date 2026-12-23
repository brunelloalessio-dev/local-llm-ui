// A text written with Fioca, beside the chat.
export const writing = {
  title: 'Scrivi con Fioca',
  /** The line of the menu of the message box and of the palette. */
  item: 'Scrivi con Fioca',
  placeholder: 'Scrivi qui, o chiedi a Fioca di cominciare.',
  paper: 'Il testo',
  name: 'Nome del testo',
  saved: 'Salvato',
  saving: 'Salvo…',
  close: 'Chiudi',
  word: 'Word',
  pdf: 'PDF',
  exported: 'Fatto',
  exportFailed: 'Non è riuscito.',
  tools: 'Aspetto del testo',
  bold: 'Grassetto',
  italic: 'Corsivo',
  heading: 'Titolo',
  headingHint: 'Titolo, poi titolo piccolo',
  bullets: '• Elenco',
  bulletsHint: 'Elenco puntato',
  numbers: '1. Elenco',
  numbersHint: 'Elenco numerato',
  /** @param count How many changes nobody has decided. */
  waiting: (count: number) => `${count} ${count === 1 ? 'modifica' : 'modifiche'} da decidere`,
  /** When nothing waits: what Fioca does with the text. */
  read: 'Fioca lo legge quando le scrivi nella chat.',
  /** @param service The online service that answers this chat. */
  readOnline: (service: string) => `Quando scrivi nella chat, il testo va a ${service}.`,
  unread: 'In questa chat Fioca non lo legge.',
  onlyDecide: 'Da qui si legge e si decide: per scrivere serve una finestra più larga.',
  acceptAll: 'Accetta tutte',
  rejectAll: 'Rifiuta tutte',
  accept: 'Accetta questa modifica',
  reject: 'Rifiuta questa modifica',
  /** @param count How many changes the answer proposed. */
  card: (count: number) => `${count} ${count === 1 ? 'modifica proposta' : 'modifiche proposte'} nel testo`,
  open: 'Apri il testo',
  /** @param name The name of the text. */
  copyOf: (name: string) => `${name} (copia)`,
  elsewhere: 'Cambiato anche altrove: qui continui in una copia.'
}

/** The small window that asks for the password of a PDF. */
export const pdfPassword = {
  title: 'Questo PDF ha una password',
  field: 'Password del PDF',
  wrong: 'Non è questa. Riprova.',
  note: 'Fioca la usa per aprire il file e poi la dimentica.',
  leave: 'Lascia stare',
  open: 'Apri',
  /** In the viewer, above the text. */
  textOnly: 'Senza password non vedi le pagine: questo è il testo che Fioca ha letto.',
  /** @param name Name of a file for a project. */
  leftOut: (name: string) => `«${name}» ha una password e non è stato aggiunto.`
}

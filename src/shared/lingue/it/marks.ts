import type { MarkColour } from '../../pdfMarks'

/** The marks put on a PDF while reading it. */
export const marks = {
  /** The buttons beside «Ask about this». */
  colours: { yellow: 'Evidenzia in giallo', green: 'Evidenzia in verde', pink: 'Evidenzia in rosa' } as Record<
    MarkColour,
    string
  >,
  note: 'Nota',
  noteHint: 'Evidenzia e scrivi una nota',
  notePlaceholder: 'Scrivi la nota…',
  noteDone: 'Fatto',
  remove: 'Togli il segno',
  /** A mark on the page, for screen readers. @param note What is written on it, or nothing. */
  mark: (note: string) => (note ? `Segno con la nota: ${note}` : 'Segno: apri per scrivere una nota o toglierlo'),
  /** A note that was already in the file. @param text Its words. */
  inFile: (text: string) => `Nota nel file: ${text}`,
  closeNote: 'Chiudi la nota',
  /** @param count How many marks. @param pages The pages with a note, already written. */
  count: (count: number, notes: number) =>
    [count === 1 ? '1 segno' : `${count} segni`, notes && (notes === 1 ? '1 nota' : `${notes} note`)]
      .filter(Boolean)
      .join(' · '),
  notSaved: 'da salvare in una copia',
  save: 'Salva una copia',
  saving: 'Salvo…',
  /** @param name The new file. */
  saved: (name: string) => `Copia salvata: ${name}`,
  /** On a phone, where the browser keeps the file. */
  downloaded: 'Copia scaricata.',
  signed: 'Il PDF era firmato: nella copia la firma digitale non vale più.',
  failed: 'Non riesco a scrivere la copia.',
  locked: 'Il PDF è protetto da password: qui non si può segnare.',
  /** The word added to the name of the copy. */
  suffix: 'segnato'
}

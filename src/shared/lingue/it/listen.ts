/** Listening to a document: the bar under it. */
export const listen = {
  start: 'Ascolta',
  resume: 'Riprendi l’ascolto',
  fromHere: 'Ascolta da qui',
  pause: 'Pausa',
  play: 'Ascolta',
  previous: 'Frase prima',
  next: 'Frase dopo',
  /** @param speed The speed now, already written. */
  speed: (speed: string) => `Velocità: ${speed}×`,
  close: 'Chiudi l’ascolto',
  bar: 'Ascolto del documento',
  page: (page: number, total: number) => `Pagina ${page} di ${total}`,
  chapter: (chapter: number, total: number) => `Capitolo ${chapter} di ${total}`,
  /** @param minutes How long is left. */
  left: (minutes: number) => (minutes === 1 ? 'circa un minuto' : `circa ${minutes} minuti`),
  /** After an hour. */
  leftHours: (hours: number, minutes: number) =>
    `circa ${hours === 1 ? 'un’ora' : `${hours} ore`}${minutes ? ` e ${minutes} minuti` : ''}`,
  /** The document was too long to be read whole. */
  cut: 'solo la parte che Fioca ha letto',
  silent: 'Qui non trovo una voce che possa leggere.'
}

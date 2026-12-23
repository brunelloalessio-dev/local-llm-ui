// «Do it all»: one card with every action of a request, and one click.
export const bundle = {
  answer: 'Ho preparato tutto qui sotto: togli o correggi quello che non va, poi conferma.',
  answerNoDay:
    'Ho preparato quello che si può senza sapere il giorno. Se me lo dici nella richiesta, aggiungo evento e promemoria.',
  event: (title: string) => `Evento: ${title}`,
  reminder: (title: string) => `Promemoria: ${title}`,
  list: (name: string) => `Lista: ${name}`,
  message: 'Messaggio da mandare',
  messageHint: 'Si copia, lo mandi tu',
  /** @param chosen How many are ticked. @param all How many there are. */
  chosen: (chosen: number, all: number) => `${chosen} di ${all}`,
  /** @param done How many were done. @param failed How many were not. */
  result: (done: number, failed: number) =>
    `${done} ${done === 1 ? 'fatta' : 'fatte'}${failed ? `, ${failed} no` : ''}`,
  /** @param count How many the click does. */
  run: (count: number) => (count === 1 ? 'Fai questa' : `Fai queste ${count}`),
  running: 'Un momento…',
  /** @param count How many are left. */
  retry: (count: number) => (count === 1 ? 'Riprova quella rimasta' : `Riprova le ${count} rimaste`),
  no: 'No, grazie',
  dropped: 'Non ho fatto niente.',
  /** @param first The first things. @param more How many more. */
  things: (first: string, more: number) => (more ? `${first} e ${more === 1 ? 'un’altra' : `altre ${more}`}` : first),
  /** @param count How many things went in the list. */
  listed: (count: number) => `Nella lista, ${count} ${count === 1 ? 'voce' : 'voci'}`,
  copied: 'Copiato',
  /** @param name The row. */
  open: (name: string) => `Correggi: ${name}`,
  title: 'Titolo',
  items: 'Una cosa per riga',
  text: 'Il messaggio',
  wrong: 'Non fatto: controlla cosa c’è scritto e il giorno.',
  copyFailed: 'Non copiato: riprova.',
  failed: 'Non fatto: riprova.'
}

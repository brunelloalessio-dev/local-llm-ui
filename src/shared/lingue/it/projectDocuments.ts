// The fixed documents of a project: their sheet, the row in the folder and the step above an answer.
export const projectDocuments = {
  /** @param name Name of the project. */
  title: (name: string) => `Documenti di ${name}`,
  subtitle: 'Polizze, contratti, listini: il modello ci cerca dentro quando una domanda lo richiede.',
  /** @param count How many documents the project holds. */
  row: (count: number) => `Documenti · ${count}`,
  menu: 'Documenti…',
  empty: 'Nessun documento. Aggiungi PDF, Word, Excel o file di testo.',
  add: 'Aggiungi documenti…',
  adding: 'Leggo i documenti…',
  addFromComputer: 'I documenti si aggiungono dal computer che fa da server.',
  /** @param name Name of the document. */
  remove: (name: string) => `Togli «${name}»`,
  /** @param name Name of the document. */
  confirmRemove: (name: string) => `Togliere «${name}» dai documenti del progetto?`,
  /**
   * Length and day of a document.
   * @param chars Characters of its text.
   * @param day Day it was added.
   */
  size: (chars: number, day: string) => `${chars.toLocaleString('it-IT')} caratteri · ${day}`,
  notInCopies:
    'Fioca tiene solo il testo, su questo computer, cifrato se le chat lo sono. Non entra nelle copie: tieni gli originali.',
  onlineModel: 'Il modello di questo progetto è online: lì non cerca nei documenti, che restano sul computer.',
  pickTitle: 'Documenti per il progetto',
  pickFilter: 'Documenti',
  /** @param name Name of the file. */
  noText: (name: string) => `«${name}» non ha testo da leggere (è una scansione?).`,
  /** @param name Name of the file. */
  unreadable: (name: string) => `«${name}» non si apre.`,
  /** @param name Name of the file. */
  tooLong: (name: string) => `«${name}» è troppo lungo: ne tengo l’inizio.`,
  /** @param max Most documents in a project. */
  full: (max: number) => `Il progetto ha già ${max} documenti: togline qualcuno.`,
  locked: 'Le chat sono chiuse: apri prima con la frase.',
  searchLabel: 'Cerca nei documenti',
  searchPlaceholder: 'Una parola dei documenti',
  /** @param page Page of the piece. */
  page: (page: number) => `Pagina ${page}`,
  /** @param query What was searched. */
  noHits: (query: string) => `Niente su «${query}».`,
  searching: 'Cerco nei documenti del progetto…',
  /** @param query What was searched. */
  searched: (query: string) => `Ho cercato nei documenti: ${query}`,
  /** @param count Documents that would be deleted with the project. */
  goWithProject: (count: number) =>
    count === 1 ? ' Anche il suo documento si cancella.' : ` Anche i suoi ${count} documenti si cancellano.`
}

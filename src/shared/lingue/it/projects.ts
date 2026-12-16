export const projects = {
  /** Name of the project a new installation starts with. */
  first: 'Personale',
  newTitle: 'Nuovo progetto',
  editTitle: 'Istruzioni del progetto',
  subtitle: 'Valgono per tutte le chat della cartella.',
  name: 'Nome',
  namePlaceholder: 'Per esempio: Casa',
  instructions: 'Istruzioni',
  instructionsPlaceholder:
    'Di che cosa si tratta e come rispondere. Per esempio: è la ristrutturazione del bagno, rispondi breve e con i prezzi in euro.',
  notes: 'Cose da ricordare',
  notesPlaceholder: 'Fatti, misure, nomi, scadenze.',
  sources: 'Siti da leggere per il digest',
  sourcesPlaceholder: 'Un sito o un feed per riga.',
  model: 'Modello',
  /** @param name The model of new chats in Settings. */
  modelDefault: (name: string) => `Quello di sempre (${name})`,
  modelHint: 'Le chat nuove di questo progetto partono con questo modello.',
  procedure: 'Procedura di partenza',
  procedureNone: 'Nessuna',
  procedureHint: 'Si applica al primo messaggio di ogni chat del progetto.',
  openAsFile: 'Apri le cose da ricordare come file',
  fileFailed: 'Il file non si apre.',
  remove: 'Elimina progetto',
  /**
   * Question before deleting, saying what is lost.
   * @param name Name of the project.
   */
  confirmRemove: (name: string) =>
    `Eliminare il progetto «${name}»? Le chat restano, fuori dalla cartella. Istruzioni e cose da ricordare si perdono.`,
  save: 'Salva',
  create: 'Crea'
}

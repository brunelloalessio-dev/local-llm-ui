/** The diary: two minutes in the evening, dictated or written. */
export const diary = {
  title: 'Diario',
  subtitle: 'Resta su questo computer. La voce diventa testo e il suono non si tiene.',
  ask: 'Com’è andata oggi?',
  /** With a page already written today. */
  more: 'C’è altro da raccontare?',
  tell: 'Racconta, due minuti',
  write: 'Scrivi',
  stop: 'Ho finito',
  /** @param seconds How many are left. */
  left: (seconds: number) => `Ancora ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`,
  listening: 'Ti ascolto…',
  text: 'La pagina di oggi',
  keep: 'Tieni',
  drop: 'Butta',
  search: 'Cerca nel diario',
  nothing: 'Nessuna pagina con queste parole.',
  pages: 'Pagine',
  today: 'Oggi',
  yesterday: 'Ieri',
  edit: 'Il testo della pagina',
  save: 'Salva',
  cancel: 'Annulla',
  remove: 'Elimina',
  /** @param day The day, in words. */
  confirmRemove: (day: string) => `Eliminare la pagina di ${day}? Non si può recuperare.`,
  noMic: 'Il microfono non è partito. Puoi scrivere.',
  failed: 'Non sono riuscito a salvare. Il testo è ancora qui.',
  /** Where the pages are, and what does not hold them. */
  note: 'Le pagine sono nel progetto «Diario»: apri lì una chat per fare domande su quello che hai raccontato. Non entrano nella copia settimanale; le porta fuori Impostazioni › Dati › Esporta i miei dati.',
  onComputer: 'Il diario si apre nella finestra di Fioca sul computer.',
  chosenInside: 'All’ora scelta arriva un avviso, solo se quel giorno non hai ancora scritto niente.'
}

/** The diary: two minutes in the evening, dictated or written. */
export const diary = {
  title: 'Diario',
  subtitle: 'Resta su questo computer. La voce diventa testo e il suono non si tiene.',
  /** Where the computer has no ears and one only writes. */
  subtitleWritten: 'Resta su questo computer.',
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
  /** Begun before midnight and kept after. */
  textYesterday: 'La pagina di ieri',
  /** @param max The most characters of a page. */
  pageFull: (max: number) =>
    `Una pagina tiene al massimo ${max.toLocaleString('it-IT')} caratteri. Non ho salvato niente: accorcia il testo.`,
  unreadable:
    'Il file del diario c’è ma non si apre. Resta dov’è: se scrivi una pagina, se ne comincia uno nuovo accanto.',
  keep: 'Tieni',
  drop: 'Butta',
  /** Asks the model of this computer for punctuation and no hesitations. */
  tidy: 'Metti in ordine',
  tidyOnline: 'Il modello scelto non è su questo computer: il diario non gli arriva.',
  tidyBusy: 'Fioca sta scrivendo una risposta. Riprova quando ha finito.',
  /** The month above the pages. */
  month: 'Il mese in uno sguardo',
  /** @param day The day, in words, that has a page. */
  dayWritten: (day: string) => `${day}, pagina scritta`,
  askDiary: 'Chiedi al diario',
  search: 'Cerca nel diario',
  nothing: 'Nessuna pagina con queste parole.',
  pages: 'Pagine',
  ago: { month: 'Un mese fa', year: 'Un anno fa' },
  today: 'Oggi',
  yesterday: 'Ieri',
  edit: 'Il testo della pagina',
  save: 'Salva',
  cancel: 'Annulla',
  remove: 'Elimina',
  /** @param day The day, in words. */
  confirmRemove: (day: string) => `Eliminare questa pagina (${day})? Non si può recuperare.`,
  noMic: 'Il microfono non è partito. Puoi scrivere.',
  failed: 'Non sono riuscito a salvare. Il testo è ancora qui.',
  /** Where the pages are, and what does not hold them. */
  note: 'Le pagine sono nel progetto «Diario»: apri lì una chat per fare domande su quello che hai raccontato. Quelle chat, come le altre, si vedono anche dal telefono. Le pagine non entrano nella copia settimanale; le porta fuori Impostazioni › Dati › Esporta i miei dati.',
  onComputer: 'Il diario si apre nella finestra di Fioca sul computer.',
  chosenInside: 'All’ora scelta arriva un avviso, solo se quel giorno non hai ancora scritto niente.'
}

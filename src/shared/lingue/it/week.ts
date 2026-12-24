// The week sheet: events and reminders from Monday to Sunday, read and not written.
export const week = {
  menu: 'Questa settimana',
  title: 'Questa settimana',
  subtitle: 'Da lunedì a domenica. Fioca legge soltanto.',
  loading: 'Leggo la settimana…',
  absent: 'Qui non c’è il Calendario del Mac.',
  off: 'Il Calendario e i Promemoria sono spenti. Si accendono in Impostazioni, dal computer.',
  denied: 'Il Mac non ha dato il permesso di leggere. Si dà in Impostazioni di Sistema.',
  failed: 'Non sono riuscito a leggere tutto. Riprova tra un momento.',
  cut: 'Ce ne sono altri: qui ci sono i più vicini.',
  empty: 'Niente',
  allDay: 'Tutto il giorno',
  event: 'Evento',
  reminder: 'Promemoria',
  /** The row of twelve months of all the projects, under the days. */
  months: {
    title: 'I prossimi mesi',
    note: 'Le scadenze dei documenti e gli eventi aggiunti dalle chat, di tutti i progetti.'
  },
  /** The deadlines found in the documents of the projects, under the days. */
  deadlines: {
    /** The language of the dates. */
    locale: 'it-IT',
    title: 'Dai tuoi documenti',
    note: 'Date trovate da Fioca nei documenti dei progetti, senza il modello. Controllale: se una è sbagliata, toglila.',
    none: 'Nei documenti dei progetti non ho trovato scadenze nei prossimi due anni.',
    onComputer: 'Le scadenze dei documenti si vedono nella finestra di Fioca sul computer.',
    kinds: {
      cancel: 'Ultimo giorno per la disdetta',
      expiry: 'Scadenza',
      renewal: 'Rinnovo',
      payment: 'Da pagare',
      warranty: 'Fine della garanzia'
    },
    page: (page: number) => `pagina ${page}`,
    inDays: (days: number) => (days === 0 ? 'oggi' : days === 1 ? 'domani' : `tra ${days} giorni`),
    remind: 'Ricordamelo prima',
    remove: 'Togli',
    removed: 'Tolta dall’elenco.',
    undo: 'Annulla',
    beforeLabel: 'Quanto prima',
    before: (days: number) =>
      days === 0 ? 'Il giorno stesso' : days === 1 ? 'Il giorno prima' : `${days} giorni prima`,
    /** What will be added. @param title The reminder. @param day Its day. */
    preview: (title: string, day: string) => `«${title}», il ${day}`,
    /** The words of the reminder. */
    reminder: (kind: string, what: string, day: string) => `${kind}: ${what} (${day})`,
    gone: 'Questa scadenza non c’è più, o quel giorno è passato.',
    writeOff: 'Per aggiungerlo accendi «Proponi eventi e promemoria» in Impostazioni › Calendario.'
  }
}

// The collection of kept sheets, tables and charts.
export const kept = {
  menu: 'Raccolta',
  title: 'Raccolta',
  subtitle: 'Testi, fogli, tabelle e grafici che hai tenuto.',
  none: 'Ancora niente',
  noneHint:
    'Il tasto «Tieni» di un foglio, di una tabella o di un grafico li mette qui, e i testi scritti con Fioca ci arrivano da soli.',
  all: 'Tutto',
  kinds: { text: 'Testi', sheet: 'Fogli', table: 'Tabelle', chart: 'Grafici' },
  one: { text: 'Testo', sheet: 'Foglio', table: 'Tabella', chart: 'Grafico' },
  /** Names given when there is nothing better. */
  nameless: { text: 'Testo senza titolo', sheet: 'Foglio', table: 'Tabella', chart: 'Grafico' },
  /** @param chat The title of the chat it comes from. */
  from: (chat: string) => `dalla chat «${chat}»`,
  keep: 'Tieni',
  done: 'Tenuta',
  doneChart: 'Tenuto nella Raccolta',
  keepChart: 'Tieni il grafico',
  sheetDone: 'Tenuto',
  sheetKept: 'Tenuto: le modifiche si salvano da sole',
  /** @param name What the menu is about. */
  actions: (name: string) => `Azioni per ${name}`,
  rename: 'Rinomina',
  newName: 'Nuovo nome',
  takeAway: 'Togli dalla Raccolta',
  /** @param name What goes away for good. */
  confirm: (name: string) => `Togliere «${name}» dalla Raccolta? Non si può recuperare.`,
  gone: 'Non c’è più.',
  failed: 'Il computer non risponde: riprova.',
  notSaved: 'L’ultima modifica non è salvata.',
  problems: {
    wrong: 'Questo non si può tenere.',
    big: 'È troppo grande per la Raccolta: scaricalo.',
    full: 'La Raccolta è piena: togli qualcosa.'
  }
}

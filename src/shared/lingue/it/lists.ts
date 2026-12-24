// Lists to tick: the sheet in the sidebar and the card «Add to the list» under an answer.
export const lists = {
  menu: 'Liste',
  title: 'Le mie liste',
  subtitle: 'La spesa, le cose da fare. Si spuntano anche dal telefono.',
  none: 'Nessuna lista, per ora',
  noneHint: 'Scrivi una cosa qui sotto, o chiedi «aggiungi il latte alla spesa».',
  /** Goes to the field of the first thing. */
  begin: 'Comincia una lista',
  listName: 'Lista',
  newItem: 'Cosa aggiungere',
  newList: 'Nuova lista',
  /** @param name The list the field adds to. */
  addTo: (name: string) => `Aggiungi a ${name}…`,
  /** @param count Things still to do. */
  count: (count: number) => String(count),
  add: 'Aggiungi',
  clear: 'Togli le spuntate',
  restart: 'Rimetti tutto da fare',
  defaultName: 'Spesa',
  /** @param name The list the card proposes to fill. */
  cardTitle: (name: string) => `Lista «${name}»`,
  /** @param count How many things the card adds. */
  cardAdd: (count: number) => (count === 1 ? 'Aggiungi' : `Aggiungi le ${count}`),
  cardNo: 'Non ora',
  /** @param name The list the things went into. */
  cardAdded: (name: string) => `Aggiunte a «${name}».`,
  cardDropped: 'Non aggiunte.',
  full: 'Ci sono già troppe liste.'
}

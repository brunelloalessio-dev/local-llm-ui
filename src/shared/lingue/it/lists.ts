// Lists to tick: the sheet in the sidebar and the card «Add to the list» under an answer.
export const lists = {
  menu: 'Liste',
  title: 'Le mie liste',
  subtitle: 'La spesa, le cose da fare. Si spuntano anche dal telefono.',
  none: 'Nessuna lista, per ora. Scrivi una cosa qui sotto, o chiedi «aggiungi il latte alla spesa».',
  listName: 'Lista',
  newItem: 'Cosa aggiungere',
  add: 'Aggiungi',
  clear: 'Togli le spuntate',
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

// Study cards drawn from a document: the card under the answer, studied one at a time.
export const study = {
  title: 'Schede di studio',
  /** @param at numero della scheda @param total quante in tutto */
  position: (at: number, total: number) => `${at} di ${total}`,
  show: 'Mostra la risposta',
  knew: 'La sapevo',
  again: 'Da ripassare',
  /** @param known quante sapute @param total quante in tutto */
  done: (known: number, total: number) => `Fatto: ne sapevi ${known} su ${total}.`,
  /** @param count quante da ripassare */
  review: (count: number) => (count === 1 ? 'Ripassa quella sbagliata' : `Ripassa le ${count} sbagliate`),
  restart: 'Ricomincia',
  reviewMenu: 'Ripassa le sbagliate',
  /** @param count quante schede tornano oggi */
  dueMenu: (count: number) => `Da ripassare oggi · ${count}`
}

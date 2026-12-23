// The card of two or three quotes side by side.
export const quotes = {
  title: 'Preventivi a confronto',
  item: 'Voce',
  missing: 'manca',
  tax: 'IVA',
  /** The VAT of a quote. @param rate Its rate, or null. */
  vat: {
    in: (rate: number | null) => (rate === null ? 'IVA inclusa' : `IVA ${rate}% inclusa`),
    out: (rate: number | null) => (rate === null ? 'IVA esclusa' : `IVA ${rate}% esclusa`),
    unknown: () => 'IVA non detta'
  },
  unsaid: 'non detto',
  total: 'Totale rifatto da Fioca',
  written: 'Totale scritto',
  /** @param firm Whose quote. @param sum What the items add up to. @param written What it says. */
  wrong: (firm: string, sum: string, written: string) =>
    `${firm}: le voci fanno ${sum} €, il preventivo dice ${written} €.`,
  /** @param firm Whose quote. @param items What it does not have. */
  lacks: (firm: string, items: string) => `In ${firm} non c’è: ${items}.`,
  noRate: (firm: string) => `${firm}: l’IVA è da aggiungere, ma il preventivo non dice quanta.`,
  noVat: (firm: string) => `${firm}: non dice se l’IVA è compresa. Chiedilo prima di confrontare i totali.`,
  /** @param amounts Prices no quote says. */
  unknown: (amounts: string) => `Controlla questi importi: non li trovo nei documenti (${amounts}).`,
  note: 'Le voci le ha abbinate il modello, i conti li ha fatti Fioca.',
  write: (firm: string) => `Scrivi a ${firm}`,
  /** The letter to a firm, with what is unclear in its quote. */
  letter: {
    hello: 'Buongiorno,',
    subject: (title: string) => `Preventivo${title ? `: ${title}` : ''}`,
    about: (title: string, total: string) =>
      `in merito al vostro preventivo${title ? ` («${title}»)` : ''} di ${total} €:`,
    wrong: (total: string, written: string) =>
      `le voci sommano ${total} €, ma il totale scritto è ${written} €. Quale vale?`,
    noVat: 'il prezzo comprende l’IVA?',
    noRate: 'l’IVA è da aggiungere: quale aliquota si applica?',
    lacks: (items: string) => `non trovo: ${items}. Sono comprese o si aggiungono al prezzo?`,
    confirm: 'vi chiedo di confermarmi il prezzo e i tempi del lavoro.',
    closing: 'Cordiali saluti'
  }
}

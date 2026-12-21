// The card of the charges that come back in a bank statement.
export const recurring = {
  title: 'Spese che tornano',
  /** The language of the dates. */
  locale: 'it-IT',
  /** @param amount The cost, already written. */
  perYear: (amount: string) => `${amount} € all’anno`,
  count: (count: number) => (count === 1 ? 'Un addebito che si ripete' : `${count} addebiti che si ripetono`),
  /** @param months 1, 2, 3, 6 or 12. */
  every: (months: number) =>
    ({ 1: 'ogni mese', 2: 'ogni 2 mesi', 3: 'ogni 3 mesi', 6: 'ogni 6 mesi', 12: 'ogni anno' })[months] ?? '',
  last: (day: string) => `ultimo ${day}`,
  rise: (from: string, to: string) => `da ${from} a ${to} €`,
  ended: 'non arriva più',
  cut: 'Il file è stato tagliato: può mancarne qualcuna.',
  note: 'I conti li fa Fioca, al prezzo di adesso. Una spesa mensile conta da tre addebiti in su.',
  columns: {
    name: 'Chi',
    every: 'Ogni',
    average: 'Importo medio',
    last: 'Ultimo',
    yearly: 'All’anno',
    total: 'Totale'
  },
  sheet: 'Apri nel foglio',
  excel: 'Excel'
}

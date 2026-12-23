import type { LedgerCategory, LedgerLine } from '../../ledger'

/** What was spent in a year, and the things bought with their warranty, from the papers of every project. */
export const ledger = {
  menu: 'Spese e acquisti',
  title: 'Spese e acquisti',
  subtitle: 'Dalle carte che tieni nei progetti.',
  /** The two parts of the sheet. */
  tabs: { spending: 'Spese', things: 'Le mie cose' },
  year: 'Anno',
  total: 'Totale',
  count: (lines: number) => (lines === 1 ? '1 spesa' : `${lines} spese`),
  /** @param count How many lines are left out of the total. */
  outside: (count: number) => (count === 1 ? '1 fuori dal totale' : `${count} fuori dal totale`),
  all: 'Tutte',
  categories: {
    bills: 'Bollette',
    shopping: 'Acquisti',
    insurance: 'Assicurazioni e contratti',
    other: 'Altro'
  } as Record<LedgerCategory, string>,
  months: 'Mese per mese',
  /** The bar of a month, for the screen reader. @param month Its name. @param amount Euros. */
  month: (month: string, amount: string) => `${month}: ${amount}`,
  allMonths: 'Tutto l’anno',
  none: 'Nessuna spesa qui.',
  empty: 'Ancora niente. Fotografa uno scontrino o una bolletta e mettila in un progetto.',
  out: 'Fuori dal totale',
  why: {
    undated: () => 'senza data',
    later: () => 'ancora da pagare',
    /** @param twin The document with the same money. */
    double: (twin: string) => `già contata: ${twin}`
  } as Record<NonNullable<LedgerLine['out']>, (twin: string) => string>,
  sheet: 'Apri nel foglio',
  sheetName: (year: number) => `Spese ${year}`,
  head: ['Giorno', 'Cosa', 'Categoria', 'Progetto', 'Euro', 'Documento'],
  thingsEmpty: 'Ancora niente. Scrivi «ho comprato…» con la foto dello scontrino, e tienilo con la sua garanzia.',
  noPrice: 'prezzo non trovato',
  warranty: (day: string) => `garanzia fino al ${day}`,
  warrantyOver: (day: string) => `garanzia finita il ${day}`
}

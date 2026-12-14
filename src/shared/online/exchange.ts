// The exchange tool's logic: the day's reference rates of the European Central Bank, read from its
// public file, and an exact conversion between two currencies. Logic only, with no Electron and no DOM.
// Nothing of the person leaves: the file is the same for everyone.
import { oneLine } from '../validate'

/** The public file with the day's rates, one euro in each currency. */
export const ECB_DAILY_URL = 'https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml'

/** The rates of one day: how much of each currency one euro buys. */
export type RateTable = { day: string; rates: Record<string, number> }

/** Names and symbols people write, for the currencies the ECB lists most often. */
const ALIASES: Record<string, string> = {
  '€': 'EUR',
  euro: 'EUR',
  euri: 'EUR',
  $: 'USD',
  us$: 'USD',
  dollaro: 'USD',
  dollari: 'USD',
  dollar: 'USD',
  dollars: 'USD',
  '£': 'GBP',
  sterlina: 'GBP',
  sterline: 'GBP',
  pound: 'GBP',
  pounds: 'GBP',
  '¥': 'JPY',
  yen: 'JPY',
  franco: 'CHF',
  franchi: 'CHF',
  'franco svizzero': 'CHF',
  'franchi svizzeri': 'CHF',
  yuan: 'CNY',
  renminbi: 'CNY',
  rublo: 'RUB',
  zloty: 'PLN',
  corona: 'SEK',
  corone: 'SEK',
  'corona svedese': 'SEK',
  'corona norvegese': 'NOK',
  'corona danese': 'DKK',
  'corona ceca': 'CZK',
  fiorino: 'HUF',
  lira: 'TRY',
  'lira turca': 'TRY',
  rupia: 'INR',
  real: 'BRL',
  'dollaro canadese': 'CAD',
  'dollaro australiano': 'AUD'
}

/**
 * Reads the ECB file: the day and one rate per currency, with the euro at 1.
 *
 * @param xml - the file, not trusted
 * @returns the table, or null when the file has no rates
 */
export function ratesFromEcb(xml: string): RateTable | null {
  const day = /<Cube\s+time=['"](\d{4}-\d{2}-\d{2})['"]/.exec(xml)?.[1]
  const rates: Record<string, number> = { EUR: 1 }
  for (const match of xml.matchAll(/<Cube\s+currency=['"]([A-Z]{3})['"]\s+rate=['"]([\d.]+)['"]/g)) {
    const rate = Number(match[2])
    if (Number.isFinite(rate) && rate > 0) rates[match[1]] = rate
  }
  return day && Object.keys(rates).length > 1 ? { day, rates } : null
}

/**
 * The code of a currency written as a code, a name or a symbol.
 *
 * @param value - what the model wrote
 * @param table - the rates, to know the codes
 * @returns the three letters, or null when the ECB does not list it
 * @example currencyCode('dollari', table) // 'USD'
 */
export function currencyCode(value: unknown, table: RateTable): string | null {
  const written = oneLine(value, 40).toLowerCase()
  const code = ALIASES[written] ?? written.toUpperCase()
  return code in table.rates ? code : null
}

/**
 * Converts an amount with the day's rates, through the euro as the ECB does.
 *
 * @param amount - how much, as the model wrote it
 * @param from - the currency it is in
 * @param to - the currency wanted
 * @param table - the day's rates
 * @returns the result for the model, or the error it can tell the person
 * @example exchange(100, 'USD', 'EUR', table) // { risultato: 95.24, ... }
 */
export function exchange(amount: unknown, from: unknown, to: unknown, table: RateTable): Record<string, unknown> {
  const value = typeof amount === 'number' ? amount : Number(String(amount ?? '').replace(',', '.'))
  if (!Number.isFinite(value)) return { errore: 'L’importo deve essere un numero.' }
  const source = currencyCode(from, table)
  const target = currencyCode(to, table)
  if (!source || !target) {
    const missing = source ? to : from
    return {
      errore: `Valuta non trovata tra quelle della BCE: ${oneLine(missing, 40)}. Usa il codice di tre lettere.`,
      valute: Object.keys(table.rates).sort().join(' ')
    }
  }
  const rate = table.rates[target] / table.rates[source]
  return {
    importo: value,
    da: source,
    a: target,
    risultato: Math.round(value * rate * 100) / 100,
    tasso: Number(rate.toPrecision(6)),
    giorno_dei_tassi: table.day,
    fonte: 'Banca centrale europea, tassi di riferimento del giorno (indicativi: banche e carte applicano i loro)'
  }
}

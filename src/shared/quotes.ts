/**
 * The «preventivi» block of an answer: two or three quotes for the same work, side by side. The model writes who asks
 * what; the totals, the VAT and what does not add up are worked out here. Logic only.
 */
import { centsText, readAmount } from './expenses'
import {
  EXPENSE_AMOUNT_MAX,
  QUOTE_FIRMS_MAX,
  QUOTE_JOINED_MIN,
  QUOTE_ITEMS_MAX,
  QUOTE_KIND_CHARS,
  QUOTE_TEXT_MAX
} from './limits'
import type { Attachment } from './types'
import { isObject, oneLine } from './validate'

/** Whether the prices of a quote have the VAT in them. */
export type QuoteVat = 'in' | 'out' | 'unknown'

/** A firm of the comparison. Money is in cents. */
export type QuoteFirm = {
  name: string
  vat: QuoteVat
  /** The rate in per cent, or null when the quote does not say it. */
  rate: number | null
  /** The sum of its items, as they are written. */
  sum: number
  /** The VAT, or null when it cannot be worked out. */
  tax: number | null
  /** The total done again by Fioca, with the VAT when it is known. */
  total: number
  /** The total the quote says, or null. */
  written: number | null
  /** The total written is not the sum of the items, with the VAT or without. */
  wrong: boolean
}

/** One kind of work, with the price of each firm; null where a firm does not have it. */
export type QuoteItem = { name: string; cents: (number | null)[] }

export type Quotes = { title: string; firms: QuoteFirm[]; items: QuoteItem[] }

/** Cents of an amount as the model wrote it, less than zero for a discount; or null. */
function centsOf(value: unknown): number | null {
  const amount = readAmount(value)
  return amount === null || Math.abs(amount) > EXPENSE_AMOUNT_MAX ? null : Math.round(amount * 100)
}

/** An item that takes money off, also when it is written without its minus. */
const DISCOUNT = /(?<!\p{L})(?:scont[oi]|ribasso|abbuono|discount)(?!\p{L})/iu

/** Whether two sums are the same but for the rounding of the VAT. */
const same = (a: number, b: number): boolean => Math.abs(a - b) <= 2

/**
 * A firm with its sums done.
 *
 * @param raw - what the model wrote of it
 * @param prices - its price for each item
 * @returns the firm, or null without a name
 */
function firmOf(raw: unknown, prices: (number | null)[]): QuoteFirm | null {
  if (!isObject(raw)) return null
  const name = oneLine(raw.nome, QUOTE_TEXT_MAX)
  if (!name) return null
  const said = oneLine(raw.iva, 40).toLowerCase()
  // «Non inclusa» has «inclusa» in it: what says no comes first.
  const vat: QuoteVat = /(?:non|not)\s+(?:è\s+)?(?:inclu|compres)|escl|excl|oltre|\+/.test(said)
    ? 'out'
    : /inclu|compres/.test(said)
      ? 'in'
      : 'unknown'
  const read = readAmount(String(raw.aliquota ?? '').replace('%', ''))
  const rate = read !== null && read > 0 && read < 100 ? read : null
  const sum = prices.reduce<number>((all, cents) => all + (cents ?? 0), 0)
  const tax =
    rate === null || vat === 'unknown'
      ? null
      : vat === 'out'
        ? Math.round((sum * rate) / 100)
        : sum - Math.round(sum / (1 + rate / 100))
  const total = vat === 'out' ? sum + (tax ?? 0) : sum
  const asked = centsOf(raw.totale)
  const written = asked !== null && asked > 0 ? asked : null
  // With VAT that nobody can work out, a total above the items may simply have it inside.
  const open = tax === null && vat !== 'in'
  return {
    name,
    vat,
    rate,
    sum,
    tax,
    total,
    written,
    // A total without the VAT is a way to write it, not a mistake.
    wrong: written !== null && !same(written, total) && !same(written, sum) && !(open && written > sum)
  }
}

/**
 * The prices of an item, one for each firm. ! gemma4 writes them in a new way each time: a plain list, as it is asked; a
 * list of objects that name the firm; or under the name of each firm, in the item or in its `importi`.
 *
 * @param item - the item
 * @param names - the firms, in order
 * @returns a price for each firm, as it is written; undefined where there is none
 */
function pricesOf(item: Record<string, unknown>, names: string[]): unknown[] {
  const plain = (name: unknown) => oneLine(name, QUOTE_TEXT_MAX).toLowerCase()
  const firms = names.map(plain)
  const list = item.importi
  if (Array.isArray(list) && !list.some(isObject)) return list
  // Each price with the firm it is of.
  const named = Array.isArray(list)
    ? list.filter(isObject).map((one) => {
        const fields = Object.entries(one)
        const whose = fields.find(([, value]) => firms.includes(plain(value)))
        return [plain(whose?.[1]), fields.find((field) => field !== whose && centsOf(field[1]) !== null)?.[1]] as const
      })
    : Object.entries(isObject(list) ? list : item).map(([name, price]) => [plain(name), price] as const)
  return firms.map((firm) => named.find(([name]) => firm && name === firm)?.[1])
}

/**
 * Reads a «preventivi» block.
 *
 * @param source - the JSON the model wrote: `ditte` with `nome`, `iva`, `aliquota`, `totale`, and `voci` with `voce`
 * and `importi`, one for each firm
 * @returns the comparison, or null when there are not two or three firms with something to compare
 */
export function parseQuotes(source: string): Quotes | null {
  let parsed: unknown
  try {
    parsed = JSON.parse(source)
  } catch {
    return null
  }
  if (!isObject(parsed) || !Array.isArray(parsed.ditte) || !Array.isArray(parsed.voci)) return null
  const count = parsed.ditte.length
  if (count < 2 || count > QUOTE_FIRMS_MAX) return null
  const names = parsed.ditte.map((firm) => (isObject(firm) ? oneLine(firm.nome, QUOTE_TEXT_MAX) : ''))
  const items = parsed.voci.slice(0, QUOTE_ITEMS_MAX).flatMap((item): QuoteItem[] => {
    if (!isObject(item)) return []
    const name = oneLine(item.voce, QUOTE_TEXT_MAX)
    const prices = pricesOf(item, names)
    const less = DISCOUNT.test(name)
    const cents = Array.from({ length: count }, (_, index) => {
      const price = centsOf(prices[index])
      return less && price !== null ? -Math.abs(price) : price
    })
    return name && cents.some((price) => price !== null) ? [{ name, cents }] : []
  })
  if (!items.length) return null
  const firms = parsed.ditte.map((firm, index) =>
    firmOf(
      firm,
      items.map(({ cents }) => cents[index])
    )
  )
  if (firms.includes(null)) return null
  return { title: oneLine(parsed.titolo, QUOTE_TEXT_MAX), firms: firms as QuoteFirm[], items }
}

/** Every number written in a text, in cents. */
function centsIn(text: string): Set<number> {
  const found = new Set<number>()
  for (const [written] of text.matchAll(/\d[\d.,]*\d|\d/g)) {
    const cents = centsOf(written)
    if (cents !== null) found.add(cents)
  }
  return found
}

/**
 * The prices that none of the quotes says: the model may have read them wrong, or worked them out.
 *
 * @param quotes - the comparison
 * @param texts - the text of the attached quotes
 * @returns them in cents, each once; none when there is no text to look in
 */
export function unknownAmounts(quotes: Quotes, texts: string[]): number[] {
  if (!texts.length) return []
  const each = texts.map(centsIn)
  /** Money, and not the rate of the VAT or the number of a line: small whole numbers do not make a sum. */
  const money = (cents: number) => cents % 100 !== 0 || cents >= QUOTE_JOINED_MIN
  /** Whether a quote says this sum, or it is that of two of its lines, joined in one. */
  const said = (price: number) =>
    each.some(
      (known) =>
        known.has(price) ||
        [...known].some((one) => one * 2 !== price && money(one) && money(price - one) && known.has(price - one))
    )
  const all = quotes.items.flatMap(({ cents }) => cents).filter((price): price is number => price !== null)
  return [...new Set(all.map(Math.abs))].filter((price) => !said(price))
}

/** The words of the grid. */
type GridWords = { item: string; missing: string; tax: string; total: string; written: string; unsaid: string }

/**
 * The comparison as plain cells, for the sheet, the Excel file and the collection.
 *
 * @param quotes - the comparison
 * @param words - the headings
 * @returns the rows: a heading with the firms, the items, the VAT, the total done again and the one written
 */
export function quotesGrid({ firms, items }: Quotes, words: GridWords): string[][] {
  // ! Text read from a document must not run as a formula once in a sheet.
  const safe = (text: string) => (/^[=+\-@]/.test(text) ? `'${text}` : text)
  const price = (cents: number | null, none: string) => (cents === null ? none : centsText(cents))
  return [
    [words.item, ...firms.map(({ name }) => safe(name))],
    ...items.map(({ name, cents }) => [safe(name), ...cents.map((one) => price(one, words.missing))]),
    [words.tax, ...firms.map(({ tax }) => price(tax, words.unsaid))],
    [words.total, ...firms.map(({ total }) => centsText(total))],
    [words.written, ...firms.map(({ written }) => price(written, words.unsaid))]
  ]
}

/** Whether an attachment is a quote: by its name, or by how it starts. */
export const looksLikeQuote = ({ nome, testo }: Pick<Attachment, 'nome' | 'testo'>): boolean =>
  /(?<!\p{L})(?:preventiv[oi]|offert[ae]|quotazion[ei]|quotation|quote|estimate)(?!\p{L})/iu.test(
    `${nome.replace(/[_-]+/g, ' ')}\n${testo.slice(0, QUOTE_KIND_CHARS)}`
  )

/**
 * What the model has to know to compare the quotes of a message. It goes with the message, not in the instructions
 * every chat pays for. ! No example with the backticks: see `chatPrompt`.
 *
 * @param documents - the documents of the message
 * @returns the note, or an empty text without two quotes
 */
export function quotesNote(documents: Pick<Attachment, 'nome' | 'testo'>[]): string {
  const count = documents.filter(looksLikeQuote).length
  if (count < 2 || count > QUOTE_FIRMS_MAX) return ''
  return (
    '\n\n[Nota di Fioca, non dell’utente] Se chiede di confrontare i preventivi, scrivi un solo blocco di codice di tipo ' +
    '«preventivi», con dentro solo JSON: titolo; ditte: elenco di oggetti con nome, iva («inclusa», «esclusa» o «non ' +
    'detta»), aliquota se c’è, totale scritto nel preventivo; voci: elenco di oggetti con voce e importi, che è un elenco di ' +
    'soli numeri, uno per ditta nello stesso ordine delle ditte. Una voce per ogni riga dei preventivi: abbina le righe dello stesso lavoro anche ' +
    'se hanno nomi diversi, ma non unire mai due righe in una; se una ditta non ha quel lavoro, l’importo è null. ' +
    'Copia i numeri come sono scritti, non sommare e non aggiungere l’IVA: un importo che non è nel preventivo è ' +
    'sbagliato, i conti li fa ' +
    'Fioca. Dopo il blocco, due o tre frasi: cosa manca in uno e cosa chiedere alle ditte.'
  )
}

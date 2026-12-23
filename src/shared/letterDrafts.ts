/**
 * The letter to a firm, written by the program from a card: the figures are those of the card. Those of a bill are
 * read from the document; those of a quote are in the block the model wrote, and the card says which ones it
 * cannot find in any quote. The person corrects the letter on its card. Logic only.
 */
import type { Bill } from './bills'
import type { BillGroup } from './billsCompare'
import type { Testi } from './lingue/index'
import type { Quotes } from './quotes'

/** How a day and a sum are written, in the language of the screen. */
export type Writers = {
  day: (key: string) => string
  money: (cents: number) => string
  number: (value: number) => string
}

/** The block the card of a letter reads. */
const block = (recipient: string, subject: string, paragraphs: (string | false)[], closing: string): string =>
  JSON.stringify({
    mittente: '',
    destinatario: recipient,
    oggetto: subject,
    testo: paragraphs.filter(Boolean).join('\n\n'),
    chiusura: closing
  })

/**
 * To the firm of the last bill of a supply.
 *
 * @param group - the bills of one supply
 * @param words - the texts of the letter
 * @param writers - days and sums
 * @returns the «lettera» block
 */
export function billLetter(group: BillGroup, words: Testi['bills']['letter'], writers: Writers): string {
  const whole = group.bills.filter((bill) => !bill.settled)
  const last: Bill = whole.at(-1) ?? group.bills[group.bills.length - 1]
  const { period, total, use } = last
  // Not every bill prints it: the newest that does.
  const account = [...group.bills].reverse().find((bill) => bill.account)?.account
  const { change } = group
  const said =
    total &&
    words.bill(
      period ? words.period(writers.day(period.from), writers.day(period.to)) : '',
      writers.money(total.cents),
      use ? `${writers.number(use.amount)} ${use.unit}` : ''
    )
  // The change is between the last bills that are whole: not always the one quoted.
  const moved =
    change &&
    change.to === period?.to &&
    change.cause !== 'same' &&
    words.moved(writers.money(Math.round(Math.abs(change.day) * 100)), change.day > 0, change.against)
  return block(
    last.firm,
    words.subject(group.kind, account?.code ?? ''),
    [
      words.hello,
      words.supply(group.kind, account ? words.account(account.what, account.code) : ''),
      said || false,
      moved || false,
      words.ask
    ],
    words.closing
  )
}

/**
 * To one of the firms of a comparison of quotes, with what Fioca found unclear in its quote.
 *
 * @param quotes - the comparison
 * @param index - which firm
 * @param words - the texts of the letter
 * @param money - a sum in the language of the screen
 * @returns the «lettera» block
 */
export function quoteLetter(
  quotes: Quotes,
  index: number,
  words: Testi['quotes']['letter'],
  money: (cents: number) => string
): string {
  const firm = quotes.firms[index]
  const lacks = quotes.items.filter(({ cents }) => cents[index] === null).map((item) => item.name)
  const questions = [
    firm.wrong && firm.written !== null && words.wrong(money(firm.total), money(firm.written)),
    firm.vat === 'unknown' && words.noVat,
    firm.vat === 'out' && firm.tax === null && words.noRate,
    lacks.length > 0 && words.lacks(lacks.join(', '))
  ].filter(Boolean)
  return block(
    firm.name,
    words.subject(quotes.title),
    [
      words.hello,
      words.about(quotes.title, money(firm.written ?? firm.total)),
      ...(questions.length ? questions : [words.confirm])
    ],
    words.closing
  )
}

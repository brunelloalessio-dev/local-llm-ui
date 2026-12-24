/**
 * The sheet for a phone call to a supplier (135): the customer number and the last bill already in the documents of the
 * project, what to ask, and room for the name of who answers and the number of the case. Logic only.
 */
import { readBill, type Bill } from './bills'
import type { Testi } from './lingue/index'
import type { PaperPage } from './paperPage'

/** What the documents already say, for the top of the sheet. */
export type CallFacts = {
  firm: string
  account?: NonNullable<Bill['account']>
  /** The latest bill: its document, when it ends and what it asked. */
  last?: { document: string; period?: { from: string; to: string }; cents?: number }
}

/** What the person writes on the sheet. */
export type CallNotes = { firm: string; account: string; ask: string; operator: string; number: string }

/**
 * Looks for the latest bill among the documents, and the newest customer number printed on one.
 *
 * @param documents - name and text of each
 * @returns what was found; an empty firm without bills
 */
export function callFacts(documents: { name: string; text: string }[]): CallFacts {
  const bills = documents.flatMap(readBill).sort((a, b) => (a.period?.to ?? '').localeCompare(b.period?.to ?? ''))
  const last = bills.at(-1)
  if (!last) return { firm: '' }
  // Not every bill prints it: the newest that does, of the same supplier.
  const account = [...bills].reverse().find((bill) => bill.account && bill.firm === last.firm)?.account
  return {
    firm: last.firm,
    ...(account && { account }),
    last: {
      document: last.document,
      ...(last.period && { period: { from: last.period.from, to: last.period.to } }),
      ...(last.total && { cents: last.total.cents })
    }
  }
}

/** The lines of the sheet, each a name and what is written for it; an empty one is left to fill by pen. */
function lines(notes: CallNotes, bill: string, words: Testi['dossier']['call']): [string, string][] {
  return [
    [words.firm, notes.firm],
    [words.account, notes.account],
    [words.lastBill, bill],
    [words.ask, notes.ask],
    [words.operator, notes.operator],
    [words.number, notes.number]
  ]
}

/**
 * The sheet for paper.
 *
 * @param title - with the name of the project
 * @param notes - what is on screen
 * @param bill - the line about the last bill
 * @param words - the texts
 * @returns what is printed
 */
export const callPage = (
  title: string,
  notes: CallNotes,
  bill: string,
  words: Testi['dossier']['call']
): PaperPage => ({
  title,
  parts: lines(notes, bill, words).flatMap(([name, value]) => [
    { kind: 'heading' as const, text: name },
    { kind: 'markdown' as const, text: value || '______________________' }
  ])
})

/** The same sheet as the text of a document, kept in the project. */
export const callText = (notes: CallNotes, bill: string, words: Testi['dossier']['call']): string =>
  lines(notes, bill, words)
    .filter(([, value]) => value.trim())
    .map(([name, value]) => `${name}: ${value.trim()}`)
    .join('\n')

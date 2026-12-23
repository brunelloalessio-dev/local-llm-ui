/**
 * What is known of a document of a project, for its dossier: which paper it is, its days, its sums and its people. Kept
 * beside the text, in the same file. ! It imports almost nothing: the documents of the projects are read with it.
 */
import { FACT_TEXT_MAX, FACTS_EACH } from './limits'
import { isObject, oneLine, realDay } from './validate'

/** Which paper it is, with the word the model writes. */
export const FACT_KINDS = {
  polizza: 'policy',
  contratto: 'contract',
  ricevuta: 'receipt',
  bolletta: 'bill',
  lettera: 'letter',
  altro: 'other'
} as const
export type FactKind = (typeof FACT_KINDS)[keyof typeof FACT_KINDS]

/** Where a fact is: its page, or null in a document without pages. */
type OnPage<T> = T & { page: number | null }
/** A day that matters: «Assicurazione», «Tagliando». `day` is `yyyy-MM-dd`. */
export type FactDay = OnPage<{ what: string; day: string }>
/** Money paid, or to pay once. `day` is empty when the paper does not say when. */
export type FactSum = OnPage<{ what: string; cents: number; day: string }>
export type FactPerson = OnPage<{ name: string; phone: string; email: string }>

/** What is known of one document. Empty lists: it was read, and says nothing of this. */
export type DocumentFacts = { kind: FactKind; days: FactDay[]; sums: FactSum[]; people: FactPerson[] }

/** The page of a figure, or null when the paper has no pages. */
const pageOf = (value: unknown): number | null =>
  Number.isInteger(value) && (value as number) > 0 ? (value as number) : null

/** The good ones of a saved list. */
function each<T>(value: unknown, read: (item: Record<string, unknown>, page: number | null) => T | null): T[] {
  return (Array.isArray(value) ? value : []).slice(0, FACTS_EACH).flatMap((item) => {
    const found = isObject(item) ? read(item, pageOf(item.page)) : null
    return found ? [found] : []
  })
}

/**
 * Checks the facts saved beside a document.
 *
 * @param value - what the file held
 * @returns them, or undefined when the document was never read for this
 */
export function factsFrom(value: unknown): DocumentFacts | undefined {
  const kind = isObject(value) && Object.values(FACT_KINDS).find((known) => known === value.kind)
  if (!isObject(value) || !kind) return undefined
  const text = (words: unknown) => oneLine(words, FACT_TEXT_MAX)
  return {
    kind,
    days: each(value.days, (item, page) => {
      const [what, day] = [text(item.what), realDay(item.day)]
      return what && day ? { what, day, page } : null
    }),
    sums: each(value.sums, (item, page) => {
      const { cents } = item
      return Number.isSafeInteger(cents) && (cents as number) > 0
        ? { what: text(item.what), cents: cents as number, day: realDay(item.day), page }
        : null
    }),
    people: each(value.people, (item, page) => {
      const person = { name: text(item.name), phone: text(item.phone), email: text(item.email), page }
      return person.name || person.phone || person.email ? person : null
    })
  }
}

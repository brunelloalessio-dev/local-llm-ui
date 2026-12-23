import { useMemo } from 'react'
import { Scale } from 'lucide-react'
import { attachmentsOf } from '../../../../shared/attachments'
import { moneyText } from '../../../../shared/expenses'
import { looksLikeQuote, parseQuotes, quotesGrid, unknownAmounts, type Quotes } from '../../../../shared/quotes'
import { quoteLetter } from '../../../../shared/letterDrafts'
import { useLanguage } from '../../language'
import { CodeBlock } from './CodeBlock'
import { useOpenChat } from './conversation'
import { GridActions } from './GridActions'
import { LetterDraft } from './LetterDraft'
import { QuotesTable } from './QuotesTable'

/**
 * What to look at before choosing: totals that do not add up, VAT not said, what is missing in one, and prices that
 * are in none of the attached quotes.
 *
 * @param quotes the comparison, or null
 * @returns the lines, and whether a price is in none of the quotes
 */
function useQuoteNotes(quotes: Quotes | null): { notes: string[]; unsure: boolean } {
  const { lingua, testi } = useLanguage()
  const words = testi.quotes
  const money = (cents: number) => moneyText(cents, lingua)
  const { conversation } = useOpenChat()
  const texts = useMemo(
    () =>
      (conversation?.messages ?? [])
        .flatMap(attachmentsOf)
        .filter(looksLikeQuote)
        .map(({ testo }) => testo),
    [conversation]
  )
  if (!quotes) return { notes: [], unsure: false }
  const { firms, items } = quotes
  const unknown = unknownAmounts(quotes, texts)
  const notes = [
    ...firms.flatMap(({ name, wrong, total, written }) =>
      wrong && written !== null ? [words.wrong(name, money(total), money(written))] : []
    ),
    ...firms.flatMap(({ name, vat, tax }) =>
      vat === 'unknown' ? [words.noVat(name)] : vat === 'out' && tax === null ? [words.noRate(name)] : []
    ),
    ...firms.flatMap(({ name }, index) => {
      const lacks = items.filter(({ cents }) => cents[index] === null).map((item) => item.name)
      return lacks.length ? [words.lacks(name, lacks.join(', '))] : []
    }),
    ...(unknown.length ? [words.unknown(unknown.map((cents) => `${money(cents)} €`).join(', '))] : [])
  ]
  return { notes, unsure: unknown.length > 0 }
}

/**
 * A «preventivi» block of an answer (proposal A of 22/12/2026): two or three quotes in one table, a column each, with
 * the total done again by Fioca next to the one written, and what to ask before choosing.
 *
 * @param props.code the JSON the model wrote
 * @returns the card, or plain code when it cannot be read
 */
export function QuotesBlock({ code }: { code: string }) {
  const { lingua, testi } = useLanguage()
  const words = testi.quotes
  const quotes = useMemo(() => parseQuotes(code), [code])
  const { notes, unsure } = useQuoteNotes(quotes)
  if (!quotes) return <CodeBlock code={code} lang="json" />
  return (
    <>
      <section className="answer-card not-prose" aria-label={words.title}>
        <p className="card-head">
          <Scale size={14} aria-hidden="true" />
          {words.title}
        </p>
        {quotes.title && <h3 className="mt-2 text-ui font-semibold">{quotes.title}</h3>}
        <QuotesTable quotes={quotes} />
        {notes.length > 0 && (
          <ul className="mt-3 space-y-1 text-sm leading-6 text-amber-100/80">
            {notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-xs text-white/70">{words.note}</p>
        <GridActions name={quotes.title || words.title} cells={() => quotesGrid(quotes, words)} />
      </section>
      <div className="not-prose">
        {quotes.firms.map((firm, index) => (
          <LetterDraft
            key={firm.name}
            label={words.write(firm.name)}
            code={quoteLetter(quotes, index, words.letter, (cents) => moneyText(cents, lingua))}
            trusted={!unsure}
          />
        ))}
      </div>
    </>
  )
}

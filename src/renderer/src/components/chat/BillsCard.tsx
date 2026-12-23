import { Receipt } from 'lucide-react'
import { billsGrid, type BillChange, type BillsFound } from '../../../../shared/billsCompare'
import { moneyText } from '../../../../shared/expenses'
import { billLetter } from '../../../../shared/letterDrafts'
import { useLanguage } from '../../language'
import { DocumentViewer } from '../viewer/DocumentViewer'
import { ProjectDocumentViewer } from '../viewer/ProjectDocumentViewer'
import { BillOpenContext } from './billOpen'
import { BillRow } from './BillRow'
import { BillsYear } from './BillsYear'
import { GridActions } from './GridActions'
import { LetterDraft } from './LetterDraft'
import { useDocumentOpen } from './useDocumentOpen'

/**
 * The bills of light and gas side by side (22/12/2026): for each supply what went up, the price or the use, then a line
 * for each bill. The program read and compared them; every figure opens the document at its page.
 *
 * @param props.found the bills
 * @returns the card
 */
export function BillsCard({ found }: { found: BillsFound }) {
  const { lingua, testi } = useLanguage()
  const words = testi.bills
  const viewer = useDocumentOpen()
  const euros = (value: number, sign: 'always' | 'never') =>
    value.toLocaleString(testi.recurring.locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
      signDisplay: sign === 'always' ? 'exceptZero' : 'never'
    })
  /** What changed, in a line: how much a day, and against which bill. */
  const said = ({ cause, day, against }: BillChange) =>
    `${cause === 'same' ? '' : `${words.perDay(euros(day, 'never'), day > 0)} `}${words.against[against]}.`
  const writers = {
    day: (key: string) => new Date(`${key}T00:00:00Z`).toLocaleDateString(testi.recurring.locale, { timeZone: 'UTC' }),
    money: (cents: number) => moneyText(cents, lingua),
    number: (value: number) => value.toLocaleString(lingua)
  }
  return (
    <>
      <section className="answer-card" aria-label={words.title}>
        <p className="card-head">
          <Receipt size={14} aria-hidden="true" />
          {words.title}
          <span className="ml-auto">{words.count(found.groups.reduce((sum, { bills }) => sum + bills.length, 0))}</span>
        </p>
        {found.groups.map(({ kind, bills, change, year }) => (
          <div key={kind} className="mt-3 text-sm leading-6">
            <h4 className="text-xs text-white/70">{words.kinds[kind]}</h4>
            {change ? (
              <>
                <p className="text-ui font-semibold">{words.verdict(change.cause, change.day > 0)}</p>
                <p className="text-xs text-white/70">
                  {said(change)}{' '}
                  {words.parts(
                    euros(change.price, 'always'),
                    euros(change.use, 'always'),
                    euros(change.fixed, 'always')
                  )}
                </p>
              </>
            ) : (
              <p className="text-xs text-white/70">{words.alone}</p>
            )}
            {year && <BillsYear year={year} />}
            <ul className="mt-2 divide-y divide-white/10 border-t border-white/10">
              {bills.map((bill, index) => (
                <BillOpenContext.Provider
                  key={`${bill.document}-${index}`}
                  value={{ document: bill.document, place: (page) => viewer.place(bill, page), open: viewer.open }}
                >
                  <BillRow bill={bill} />
                </BillOpenContext.Provider>
              ))}
            </ul>
          </div>
        ))}
        <p className="mt-2 text-xs text-white/70">{words.note}</p>
        <GridActions name={words.title} cells={() => billsGrid(found, words)} />
        {viewer.opened?.kind === 'attachment' && <DocumentViewer place={viewer.opened.place} onClose={viewer.close} />}
        {viewer.opened?.kind === 'project' && (
          <ProjectDocumentViewer place={viewer.opened.place} onClose={viewer.close} />
        )}
      </section>
      {found.groups.map((group) => (
        <LetterDraft
          key={group.kind}
          label={words.write(words.kinds[group.kind])}
          code={billLetter(group, words.letter, writers)}
          trusted
        />
      ))}
    </>
  )
}

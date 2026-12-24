import { ChevronLeft } from 'lucide-react'
import { useEffect, useState } from 'react'
import { dayWords } from '../../../../shared/deadlines'
import { eurosText } from '../../../../shared/expenses'
import { CALL_ASK_MAX } from '../../../../shared/limits'
import { callPage, callText, type CallFacts, type CallNotes } from '../../../../shared/phoneCall'
import type { Notebook } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { PrintButton } from '../common/PrintButton'
import { refreshProjectDocuments } from '../sidebar/projectDocsStore'
import { CallField } from './CallField'

/** The sheet before anything is read or typed. */
const EMPTY: CallNotes = { firm: '', account: '', ask: '', operator: '', number: '' }

/** What was written, by project: going back to a document during the call, or closing the sheet, loses nothing. */
const written = new Map<string, CallNotes>()

/**
 * The sheet for a phone call (135): what the bills say already filled in, the rest to write, to print and to keep.
 *
 * @param props.project the project
 * @param props.onBack goes back to the dossier
 * @returns the form, in the place of the dossier
 */
export function CallForm({ project, onBack }: { project: Notebook; onBack: () => void }) {
  const { lingua, testi } = useLanguage()
  const words = testi.dossier.call
  const [notes, setNotes] = useState(() => written.get(project.id) ?? EMPTY)
  const [facts, setFacts] = useState<CallFacts | null>(null)
  const [kept, setKept] = useState<boolean | null>(null)

  useEffect(() => {
    written.set(project.id, notes)
  }, [project.id, notes])

  useEffect(() => {
    let live = true
    void window.lume.dossier?.callFacts(project.id).then((found) => {
      if (!live) return
      setFacts(found)
      const account = found.account && testi.bills.letter.account(found.account.what, found.account.code)
      // What was typed while the computer was reading stays.
      setNotes((now) => ({ ...now, firm: now.firm || found.firm, account: now.account || account || '' }))
    })
    return () => {
      live = false
    }
  }, [project.id, testi])

  const say = (day: string) => dayWords(day, testi.week.deadlines.locale, new Date())
  const last = facts?.last
  const bill = last
    ? words.bill(
        last.document,
        last.period ? `${say(last.period.from)} – ${say(last.period.to)}` : '',
        last.cents === undefined ? '' : eurosText(last.cents, lingua)
      )
    : ''
  /** One line of the sheet, which forgets «kept» once changed. */
  const field = (name: keyof CallNotes, label: string) => (
    <CallField
      label={label}
      value={notes[name]}
      onChange={(value) => {
        setKept(null)
        setNotes({ ...notes, [name]: value })
      }}
    />
  )

  return (
    <div className="space-y-3 text-sm">
      <button type="button" onClick={onBack} className="btn btn-ghost">
        <ChevronLeft size={16} aria-hidden />
        {testi.dossier.title(project.nome)}
      </button>
      <p className="text-white/70">{words.subtitle}</p>
      {field('firm', words.firm)}
      {field('account', words.account)}
      {facts && <p className="text-xs text-white/70">{last ? `${words.lastBill}: ${bill}` : words.noBill}</p>}
      <label className="block space-y-1">
        <span className="text-xs text-white/70">{words.ask}</span>
        <textarea
          rows={3}
          maxLength={CALL_ASK_MAX}
          value={notes.ask}
          onChange={(event) => {
            setKept(null)
            setNotes({ ...notes, ask: event.target.value })
          }}
          className="field w-full resize-y"
        />
      </label>
      {field('operator', words.operator)}
      {field('number', words.number)}
      <div className="flex flex-wrap gap-2">
        <PrintButton page={() => callPage(words.title(project.nome), notes, bill, words)} />
        <button
          type="button"
          className="btn btn-solid"
          onClick={() =>
            void window.lume.dossier
              ?.keepCall(project.id, callText(notes, bill, words))
              .catch(() => false)
              .then((done) => {
                setKept(done === true)
                // The dossier reads its documents again when their list changes.
                return done ? refreshProjectDocuments() : undefined
              })
          }
        >
          {words.keep}
        </button>
      </div>
      {kept !== null && (
        <p role="status" className="text-xs text-white/70">
          {kept ? words.kept : words.notKept}
        </p>
      )}
    </div>
  )
}

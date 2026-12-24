import { useState } from 'react'
import { dayWords, daysTo } from '../../../../shared/deadlines'
import { useReadyFrame } from '../../app/appFrame'
import { useLanguage } from '../../language'
import { ReminderChoice } from '../sidebar/ReminderChoice'
import { useMessageBox, useOpenChat } from './conversation'
import { PaperProject } from './PaperProject'
import { usePaperView } from './paperView'

/**
 * The buttons of the card of a paper: a reminder, a project, an answer. Each of the first two opens its own line, and
 * writes only with the click on it. No props.
 *
 * @returns the buttons, or what was already done
 */
export function PaperActions() {
  const { paper: words, week } = useLanguage().testi
  const { settings } = useReadyFrame()
  const { busy } = useOpenChat()
  const { onSend } = useMessageBox()
  const { card, form, doubts, decide } = usePaperView()
  const [open, setOpen] = useState<'remind' | 'project' | null>(null)
  const [now] = useState(() => new Date())
  const say = (day: string) => dayWords(day, week.deadlines.locale, now)
  const project = settings.quaderni.find(({ id }) => id === card.projectId)?.nome ?? ''
  const what = [card.name, card.from].filter(Boolean).join(' · ')
  const kind = week.deadlines.kinds[card.kind === 'bill' ? 'payment' : 'expiry']
  /** Opens a line, or closes it. */
  const toggle = (which: 'remind' | 'project') => setOpen(open === which ? null : which)

  return (
    <div className="mt-3 space-y-2 text-sm">
      {card.document && <p>{words.kept(card.document, project)}</p>}
      {card.reminded && <p>{(card.remindedFile ? words.remindedFile : words.reminded)(say(card.reminded))}</p>}
      <div className="flex flex-wrap gap-2">
        {!card.reminded && (
          <button
            type="button"
            className="btn btn-solid"
            aria-expanded={open === 'remind'}
            // ! A day in doubt is settled first: the note above says why.
            disabled={!form.day || Boolean(doubts.day) || daysTo(form.day, now) < 0}
            onClick={() => toggle('remind')}
          >
            {words.remind}
          </button>
        )}
        {!card.document && (
          <button
            type="button"
            className="btn btn-outline"
            aria-expanded={open === 'project'}
            disabled={Boolean(doubts.day || doubts.cents)}
            onClick={() => toggle('project')}
          >
            {words.keep}
          </button>
        )}
        <button type="button" className="btn btn-outline" disabled={busy} onClick={() => onSend(words.replyRequest)}>
          {words.reply}
        </button>
      </div>
      {open === 'remind' && !card.reminded && (
        <ReminderChoice
          // Another day has other choices.
          key={form.day}
          due={{ day: form.day, title: week.deadlines.reminder(kind, what, say(form.day)) }}
          onAdd={(before) => decide({ before })}
          onClose={() => setOpen(null)}
        />
      )}
      {open === 'project' && !card.document && <PaperProject onClose={() => setOpen(null)} />}
    </div>
  )
}

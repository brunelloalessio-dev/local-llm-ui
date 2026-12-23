import { useState } from 'react'
import { Bell } from 'lucide-react'
import { reminderIn } from '../../../../shared/answerReminder'
import { daysTo } from '../../../../shared/deadlines'
import { EVENT_TITLE_MAX } from '../../../../shared/limits'
import { useLanguage } from '../../language'
import { ReminderChoice } from '../sidebar/ReminderChoice'
import { useAnswer } from './answerView'

/**
 * «Ricordamelo» under an answer (proposal A of 23/12/2026): the words and the day found in it, to correct, and how many
 * days before. Nothing is written until «Add». No props: it reads the answer around it.
 *
 * @returns the card
 */
export function AnswerReminder() {
  const { testi } = useLanguage()
  const words = testi.reminders.answer
  const { message, shown, conversation, setReminding } = useAnswer()
  const [now] = useState(() => new Date())
  const [form, setForm] = useState(() => reminderIn(shown.content, conversation?.title ?? '', now))
  const title = form.title.trim()
  const ready = Boolean(title && form.day && daysTo(form.day, now) >= 0)
  const close = () => setReminding(false)
  return (
    <section className="answer-card text-sm" aria-label={words.button}>
      <p className="card-head">
        <Bell size={14} aria-hidden="true" />
        {words.button}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <input
          className="field min-w-0 flex-1 basis-full"
          aria-label={words.what}
          maxLength={EVENT_TITLE_MAX}
          value={form.title}
          onChange={(event) => setForm({ ...form, title: event.target.value })}
        />
        <input
          type="date"
          className="field"
          aria-label={words.day}
          value={form.day}
          onChange={(event) => setForm({ ...form, day: event.target.value })}
        />
      </div>
      {ready ? (
        <ReminderChoice
          // Another day has other choices.
          key={form.day}
          due={{ day: form.day, title }}
          onAdd={(before) =>
            window.lume
              .ricordaRisposta(conversation?.id ?? '', message.id, { title, day: form.day, before })
              .catch(() => null)
          }
          onClose={close}
        />
      ) : (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <p className="min-w-0 flex-1 text-xs text-white/70">
            {form.day && title ? testi.paper.past : title ? words.pick : words.write}
          </p>
          <button type="button" className="btn btn-ghost" onClick={close}>
            {testi.calendar.event.no}
          </button>
        </div>
      )}
    </section>
  )
}

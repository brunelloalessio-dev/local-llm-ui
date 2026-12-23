import { useState } from 'react'
import { ListChecks } from 'lucide-react'
import type { Minutes } from '../../../../shared/minutes'
import { useLanguage } from '../../language'
import { MinutesRemind } from './MinutesRemind'
import { MinutesTaskRow } from './MinutesTaskRow'
import { useMinutes } from './useMinutes'

/**
 * What a meeting decided and left to do (proposal A of 23/12/2026): the tasks are ticked, then go in the list or in the
 * Reminders with a click.
 *
 * @param props.card what was read
 * @returns the card
 */
export function MinutesCard({ card }: { card: Minutes }) {
  const words = useLanguage().testi.minutes
  const { ticked, toggle, forList, forDays, busy, problem, toList, remind } = useMinutes(card)
  const [open, setOpen] = useState(false)
  const { decisions, tasks } = card
  return (
    <section className="answer-card text-sm" aria-label={words.title}>
      <p className="card-head">
        <ListChecks size={14} aria-hidden="true" />
        {words.title}
        <span className="ml-auto">{words.count(decisions.length, tasks.length)}</span>
      </p>
      {decisions.length > 0 && (
        <div className="mt-3">
          <h4 className="text-xs text-white/70">{words.decided}</h4>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            {decisions.map((decision) => (
              <li key={decision} className="break-words">
                {decision}
              </li>
            ))}
          </ul>
        </div>
      )}
      {tasks.length > 0 && (
        <div className="mt-3">
          <h4 className="text-xs text-white/70">{words.todo}</h4>
          <ul>
            {tasks.map((task, index) => (
              <MinutesTaskRow key={index} task={task} ticked={ticked.has(index)} onToggle={() => toggle(index)} />
            ))}
          </ul>
          <div className="mt-2 flex flex-wrap gap-2">
            {forList.length > 0 && (
              <button type="button" className="btn btn-solid" disabled={busy} onClick={() => void toList()}>
                {words.toList(forList.length)}
              </button>
            )}
            {forDays.length > 0 && (
              <button
                type="button"
                className="btn btn-outline"
                aria-expanded={open}
                disabled={busy}
                onClick={() => setOpen(!open)}
              >
                {words.remind(forDays.length)}
              </button>
            )}
          </div>
          {open && forDays.length > 0 && (
            <MinutesRemind
              // Other tasks have other choices.
              key={forDays.join()}
              tasks={forDays.map((at) => tasks[at])}
              onAdd={(before) => void remind(before)}
              onClose={() => setOpen(false)}
            />
          )}
          {problem && (
            <p role="alert" className="mt-2 text-xs text-red-300">
              {problem}
            </p>
          )}
          <p className="mt-2 text-xs text-white/70">{words.note}</p>
        </div>
      )}
    </section>
  )
}

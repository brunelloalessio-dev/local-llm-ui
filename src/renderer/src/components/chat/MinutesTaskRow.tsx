import { dayWords } from '../../../../shared/deadlines'
import type { MinutesTask } from '../../../../shared/minutes'
import { useLanguage } from '../../language'

/**
 * One thing a meeting left to do, with its tick: who does it, by when, and where it was put already.
 *
 * @param props.task the task
 * @param props.ticked whether the buttons under the card take it
 * @param props.onToggle ticks it, or not
 * @returns the row
 */
export function MinutesTaskRow({
  task,
  ticked,
  onToggle
}: {
  task: MinutesTask
  ticked: boolean
  onToggle: () => void
}) {
  const { minutes: words, week } = useLanguage().testi
  const { what, who, when, day, listed, reminded, remindedFile, quote } = task
  const say = (key: string) => dayWords(key, week.deadlines.locale, new Date())
  // The words of the meeting and the day worked out from them, side by side: a wrong one is seen.
  const by = when && day ? `${when} (${say(day)})` : when
  const put = reminded && (remindedFile ? words.remindedFile : words.reminded)(say(reminded))
  const more = [who, by, listed && words.listed, put].filter(Boolean).join(' · ')
  return (
    <li>
      <label className="flex cursor-pointer items-start gap-2 py-1.5" title={quote}>
        <input type="checkbox" className="mt-1 size-4 shrink-0 accent-cream" checked={ticked} onChange={onToggle} />
        <span className="min-w-0">
          <span className="block break-words">{what}</span>
          {more && <span className="block text-xs text-white/70">{more}</span>}
        </span>
      </label>
    </li>
  )
}

import { useState } from 'react'
import { DEADLINE_SOON_DAYS } from '../../../../shared/limits'
import { daysTo, dayWords, type ListedDeadline } from '../../../../shared/deadlines'
import { useLanguage } from '../../language'
import { useNow } from '../common/useNow'
import { DeadlineReminder } from './DeadlineReminder'

/**
 * One deadline: what it is, its document and page, the day and how far it is. A click on it opens the document.
 *
 * @param props.item the deadline
 * @param props.onOpen opens its document at the page
 * @param props.onRemove takes it away because it is wrong
 * @returns the line, with the reminder under it once asked for
 */
export function DeadlineRow({
  item,
  onOpen,
  onRemove
}: {
  item: ListedDeadline
  onOpen: () => void
  onRemove: () => void
}) {
  const words = useLanguage().testi.week.deadlines
  const [asking, setAsking] = useState(false)
  const now = new Date(useNow(60_000))
  const days = daysTo(item.day, now)
  const place = [item.document, item.page && words.page(item.page), item.project].filter(Boolean).join(' · ')
  return (
    <li className="py-2">
      <button
        type="button"
        onClick={onOpen}
        className="-mx-2 flex w-[calc(100%+1rem)] items-start justify-between gap-3 rounded-lg px-2 py-1 text-left hover:bg-white/5"
      >
        <span className="min-w-0">
          <span className="block text-sm">{item.what}</span>
          <span className="block text-xs text-white/70">{words.kinds[item.kind]}</span>
          <span className="block break-words text-xs text-white/70">{place}</span>
        </span>
        <span className="shrink-0 text-right">
          <span className="block text-sm tabular-nums">{dayWords(item.day, words.locale, now, 'short')}</span>
          <span className={`block text-xs ${days <= DEADLINE_SOON_DAYS ? 'text-amber-100/80' : 'text-white/70'}`}>
            {words.inDays(days)}
          </span>
        </span>
      </button>
      {asking ? (
        <DeadlineReminder item={item} onClose={() => setAsking(false)} />
      ) : (
        <div className="mt-1 flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-outline"
            aria-label={`${words.remind}: ${item.what}`}
            onClick={() => setAsking(true)}
          >
            {words.remind}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            aria-label={`${words.remove}: ${item.what}`}
            onClick={onRemove}
          >
            {words.remove}
          </button>
        </div>
      )}
    </li>
  )
}

import { dayWords, daysTo } from '../../../../shared/deadlines'
import type { TimelineItem } from '../../../../shared/timeline'
import { useSheetActions } from '../../app/sheetState'
import { useLanguage } from '../../language'
import { useCloseSheet } from '../common/closeSheet'
import { DossierSource } from './DossierSource'
import { useDossierView } from './dossierView'
import { useDayName } from './useDayName'

/**
 * One thing of the month that is open: what it is, its day, and the document or the chat it comes from.
 *
 * @param props.item the thing
 * @returns the row
 */
export function TimelineRow({ item }: { item: TimelineItem }) {
  const { dossier: words, week } = useLanguage().testi
  const { now } = useDossierView()
  const { mutate } = useSheetActions()
  const close = useCloseSheet()
  const nameOf = useDayName()
  const left = daysTo(item.day, now)
  const when = left < 0 ? words.past : week.deadlines.inDays(left)
  const what = item.kind === 'due' ? nameOf(item.due) : item.kind === 'event' ? item.what : words.timeline.added
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
      <span className="min-w-0 flex-1">
        <span className="break-words">{what}</span>
        <span className={`block text-xs ${item.soon ? 'text-amber-100/80' : 'text-white/70'}`}>
          {dayWords(item.day, week.deadlines.locale, now)}
          {item.kind !== 'document' && ` · ${when}`}
        </span>
      </span>
      <span className="min-w-0 max-w-[50%]">
        {item.kind === 'event' ? (
          <button
            type="button"
            className="text-xs underline decoration-white/30 underline-offset-2 hover:decoration-white"
            onClick={() => {
              close()
              void mutate(() => window.lume.setActive(item.chatId), true)
            }}
          >
            {words.timeline.chat}
          </button>
        ) : (
          <DossierSource source={item.kind === 'due' ? item.due : { document: item.name, page: null }} />
        )}
      </span>
    </li>
  )
}

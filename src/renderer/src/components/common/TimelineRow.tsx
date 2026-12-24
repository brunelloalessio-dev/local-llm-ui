import type { Source } from '../../../../shared/dossier'
import { dayWords, daysTo } from '../../../../shared/deadlines'
import type { TimelineItem, TimelineProject } from '../../../../shared/timeline'
import { useSheetActions } from '../../app/sheetState'
import { useLanguage } from '../../language'
import { SourceLink } from '../dossier/SourceLink'
import { useDayName } from '../dossier/useDayName'
import { useCloseSheet } from './closeSheet'

/**
 * One thing of the month that is open: what it is, its day, its project when the row holds more than one, and the
 * document or the chat it comes from.
 *
 * @param props.item the thing
 * @param props.now today
 * @param props.onOpen opens a document at its page, or null where it cannot be opened
 * @returns the row
 */
export function TimelineRow({
  item,
  now,
  onOpen
}: {
  item: TimelineItem
  now: Date
  onOpen: ((source: Source, project?: TimelineProject) => void) | null
}) {
  const { dossier: words, week } = useLanguage().testi
  const { mutate } = useSheetActions()
  const close = useCloseSheet()
  const nameOf = useDayName()
  const { kind, day, soon, project } = item
  const left = daysTo(day, now)
  const when = left < 0 ? words.past : week.deadlines.inDays(left)
  /** What it is. Among many projects «Scadenza» alone would not say of what. */
  const what = () => {
    if (item.kind === 'event') return item.what
    if (item.kind === 'document') return words.timeline.added
    return project && item.due.kind ? `${nameOf(item.due)}: ${item.due.what}` : nameOf(item.due)
  }
  const under = [dayWords(day, week.deadlines.locale, now), kind !== 'document' && when, project?.name]
  const source = item.kind === 'due' ? item.due : item.kind === 'document' ? { document: item.name, page: null } : null
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
      <span className="min-w-0 flex-1">
        <span className="break-words">{what()}</span>
        <span className={`block text-xs ${soon ? 'text-amber-100/80' : 'text-white/70'}`}>
          {under.filter(Boolean).join(' · ')}
        </span>
      </span>
      <span className="min-w-0 max-w-[50%]">
        {source && <SourceLink source={source} onOpen={onOpen && (() => onOpen(source, project))} />}
        {item.kind === 'event' && (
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
        )}
      </span>
    </li>
  )
}

import type { Overlap } from '../../../../shared/eventOverlap'
import { useLanguage } from '../../language'

/**
 * On an event card, the appointments already in the calendar at the same time, in one gentle line.
 *
 * @param props.overlaps what was found when the card was made; none: nothing is shown
 * @returns the line, or nothing
 */
export function OverlapLine({ overlaps }: { overlaps?: Overlap[] }) {
  const { lingua, testi } = useLanguage()
  if (!overlaps?.length) return null
  const items = overlaps.map((item) => `«${item.title}» ${item.from}–${item.to}`)
  return (
    <p className="mt-2 text-xs text-amber-100/80" role="note">
      {testi.calendar.event.overlaps(new Intl.ListFormat(lingua, { type: 'conjunction' }).format(items))}
    </p>
  )
}

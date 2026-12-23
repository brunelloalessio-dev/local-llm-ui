import type { WeekItem } from '../../../../shared/week'
import { useLanguage } from '../../language'
import { WishesDraft } from '../common/WishesDraft'

/**
 * The clock in front of a line. «All day» is only an all-day event.
 * A timed event on a middle day, and a reminder without a time, have no clock.
 *
 * @param item - one line of the week
 * @param allDay - the words for an all-day event
 * @returns the prefix, including the separator, or `''`
 */
function lineClock(item: WeekItem, allDay: string): string {
  if (item.allDay) return `${allDay} · `
  if (item.time) return `${item.time} · `
  return ''
}

/**
 * One line of the week: an event, a reminder, or a birthday with its wishes.
 *
 * @param props.item the line
 * @returns the row of the list
 */
export function WeekRow({ item }: { item: WeekItem }) {
  const { week: texts, birthdays } = useLanguage().testi
  if (item.kind === 'birthday')
    return (
      <li>
        <p className="text-sm">{birthdays.line({ name: item.title, age: item.age, leap: item.leap })}</p>
        <p className="text-xs text-white/70">{birthdays.source}</p>
        <WishesDraft person={{ name: item.title, age: item.age }} />
      </li>
    )
  return (
    <li>
      <p className="text-sm">
        {lineClock(item, texts.allDay)}
        {item.title}
      </p>
      <p className="text-xs text-white/70">
        {item.kind === 'event' ? texts.event : texts.reminder}
        {item.place ? ` · ${item.place}` : ''}
      </p>
    </li>
  )
}

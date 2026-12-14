import { Repeat } from 'lucide-react'
import { REPEATS, type Repeat as RepeatChoice } from '../../../../shared/calendarEvent'
import { useLanguage } from '../../language'
import { ChoiceNameContext } from '../common/choiceName'
import { Select } from '../common/Select'

/**
 * «Repeat» on the card of an event or a reminder, before it is added.
 *
 * @param props.value the repetition, or `none`
 * @param props.weekday the day of the week of the first time, 0 is Sunday
 * @param props.onChange the choice made
 * @returns the menu, with its icon in place of a written name
 */
export function RepeatRow({
  value,
  weekday,
  onChange
}: {
  value: RepeatChoice | 'none'
  weekday: number
  onChange: (value: RepeatChoice | 'none') => void
}) {
  const words = useLanguage().testi.calendar.event.repeat
  const names = { ...words, weekly: words.weekly(words.days[weekday]) }
  return (
    <ChoiceNameContext.Provider value={{ label: words.label, icon: <Repeat size={14} aria-hidden="true" /> }}>
      <Select
        value={value}
        onChange={(id) => onChange(id as RepeatChoice | 'none')}
        options={[['none', words.never], ...REPEATS.map((repeat): [string, string] => [repeat, names[repeat]])]}
      />
    </ChoiceNameContext.Provider>
  )
}

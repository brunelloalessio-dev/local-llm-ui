import { REPEATS, type Repeat } from '../../../../shared/calendarEvent'
import { useLanguage } from '../../language'
import { ChoiceNameContext } from '../common/choiceName'
import { Select } from '../common/Select'

/**
 * «Repeat» on the card of an event or a reminder, before it is added.
 *
 * @param props.value the repetition, or `none`
 * @param props.weekday the day of the week of the first time, 0 is Sunday
 * @param props.onChange the choice made
 * @returns the name of the choice and its menu
 */
export function RepeatRow({
  value,
  weekday,
  onChange
}: {
  value: Repeat | 'none'
  weekday: number
  onChange: (value: Repeat | 'none') => void
}) {
  const words = useLanguage().testi.calendar.event.repeat
  const names = { ...words, weekly: words.weekly(words.days[weekday]) }
  return (
    <div className="mt-2 flex items-center gap-2 text-xs text-white/70">
      <span aria-hidden="true">{words.label}</span>
      <ChoiceNameContext.Provider value={{ label: words.label }}>
        <Select
          value={value}
          onChange={(id) => onChange(id as Repeat | 'none')}
          options={[['none', words.never], ...REPEATS.map((repeat): [string, string] => [repeat, names[repeat]])]}
        />
      </ChoiceNameContext.Provider>
    </div>
  )
}

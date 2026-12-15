import { CalendarDays, ListTodo } from 'lucide-react'
import type { CardKind } from '../../../../shared/calendarEvent'
import { useLanguage } from '../../language'
import { ChoiceNameContext } from '../common/choiceName'
import { Select } from '../common/Select'

/**
 * «Reminders» or «Calendar» on a card that can go either way, such as the month-end deadlines.
 *
 * @param props.value the kind chosen
 * @param props.onChange the choice made
 * @returns the menu, with its icon in place of a written name
 */
export function KindRow({ value, onChange }: { value: CardKind; onChange: (value: CardKind) => void }) {
  const words = useLanguage().testi.calendar.event.list.kind
  const Icon = value === 'reminder' ? ListTodo : CalendarDays
  return (
    <ChoiceNameContext.Provider value={{ label: words.label, icon: <Icon size={14} aria-hidden="true" /> }}>
      <Select
        value={value}
        onChange={(id) => onChange(id === 'event' ? 'event' : 'reminder')}
        options={[
          ['reminder', words.reminder],
          ['event', words.event]
        ]}
      />
    </ChoiceNameContext.Provider>
  )
}

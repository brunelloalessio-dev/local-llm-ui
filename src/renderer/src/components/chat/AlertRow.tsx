import { alertsFor, type Alert } from '../../../../shared/calendarEvent'
import { useLanguage } from '../../language'
import { ChoiceNameContext } from '../common/choiceName'
import { Select } from '../common/Select'

/**
 * «Alert» on the card of an event, before it is added: when the Calendar warns before it starts.
 *
 * @param props.value the alert, or `none`
 * @param props.allDay whether the event lasts all day: then only «the day before» is offered
 * @param props.onChange the choice made
 * @returns the name of the choice and its menu
 */
export function AlertRow({
  value,
  allDay,
  onChange
}: {
  value: Alert | 'none'
  allDay: boolean
  onChange: (value: Alert | 'none') => void
}) {
  const words = useLanguage().testi.calendar.event.alert
  const options: [string, string][] = [
    ['none', words.none],
    ...alertsFor(allDay).map((alert): [string, string] => [String(alert), words[alert]])
  ]
  return (
    <div className="mt-2 flex items-center gap-2 text-xs text-white/70">
      <span aria-hidden="true">{words.label}</span>
      <ChoiceNameContext.Provider value={{ label: words.label }}>
        <Select
          value={String(value)}
          onChange={(id) => onChange(id === 'none' ? 'none' : (Number(id) as Alert))}
          options={options}
        />
      </ChoiceNameContext.Provider>
    </div>
  )
}

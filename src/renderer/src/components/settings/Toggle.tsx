import { SettingRow } from './SettingRow'

/**
 * A setting that is on or off: a row with a switch. Clicking anywhere on the row flips it.
 *
 * @param props.name name of the setting
 * @param props.note explanation under the name
 * @param props.checked whether it is on
 * @param props.disabled whether it cannot be changed
 * @param props.onChange called with the new value
 * @returns the row
 */
export function Toggle({
  name,
  note,
  checked,
  disabled,
  onChange
}: {
  name: string
  note?: string
  checked: boolean
  disabled?: boolean
  onChange: (on: boolean) => void
}) {
  return (
    <label className="block cursor-pointer">
      <SettingRow name={name} note={note}>
        <input
          type="checkbox"
          role="switch"
          className="levetta"
          checked={checked}
          disabled={disabled}
          onChange={(event) => onChange(event.target.checked)}
        />
      </SettingRow>
    </label>
  )
}

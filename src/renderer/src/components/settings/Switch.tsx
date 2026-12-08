/**
 * The on-off lever of a `Toggle`.
 *
 * @param props.checked whether it is on
 * @param props.disabled whether it cannot be changed
 * @param props.onChange called with the new value
 * @returns the checkbox drawn as a switch
 */
export function Switch({
  checked,
  disabled,
  onChange
}: {
  checked: boolean
  disabled?: boolean
  onChange: (on: boolean) => void
}) {
  return (
    <input
      type="checkbox"
      role="switch"
      className="levetta"
      checked={checked}
      disabled={disabled}
      onChange={(event) => onChange(event.target.checked)}
    />
  )
}

import { Riga } from './Riga'

/**
 * A setting that is on or off: a row with a switch. Clicking anywhere on the row flips it.
 *
 * @param props.nome name of the setting
 * @param props.nota explanation under the name
 * @param props.checked whether it is on
 * @param props.disabled whether it cannot be changed
 * @param props.onChange called with the new value
 * @returns the row
 */
export function Levetta({
  nome,
  nota,
  checked,
  disabled,
  onChange
}: {
  nome: string
  nota?: string
  checked: boolean
  disabled?: boolean
  onChange: (acceso: boolean) => void
}) {
  return (
    <label className="block cursor-pointer">
      <Riga nome={nome} nota={nota}>
        <input
          type="checkbox"
          role="switch"
          className="levetta"
          checked={checked}
          disabled={disabled}
          onChange={(event) => onChange(event.target.checked)}
        />
      </Riga>
    </label>
  )
}

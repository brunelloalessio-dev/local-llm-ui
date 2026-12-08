import { Riga } from './Riga'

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

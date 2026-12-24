import { CALL_ASK_MAX } from '../../../../shared/limits'

/**
 * One line of the sheet of a phone call: its name and a field.
 *
 * @param props.label the name of the line
 * @param props.value what is written
 * @param props.onChange told what was typed
 * @returns the labelled field
 */
export function CallField(props: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block space-y-1">
      <span className="text-xs text-white/70">{props.label}</span>
      <input
        value={props.value}
        maxLength={CALL_ASK_MAX}
        onChange={(event) => props.onChange(event.target.value)}
        className="field w-full"
      />
    </label>
  )
}

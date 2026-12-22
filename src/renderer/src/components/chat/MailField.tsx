import { MAIL_LINE_MAX } from '../../../../shared/limits'

/** A line of the draft: its name, what is in it, and for the addresses an example and what is wrong. */
type MailLine = { label: string; value: string; example?: string; problem?: string }

/**
 * The recipients or the subject of a drafted mail, to correct.
 *
 * @param props.line the field
 * @param props.onChange takes what is written
 * @returns the field
 */
export function MailField({ line, onChange }: { line: MailLine; onChange: (value: string) => void }) {
  return (
    <div>
      <label className="block">
        <span className="mb-1 block text-xs text-white/70">{line.label}</span>
        <input
          className="field w-full"
          // The keyboard of the phone with the «@», and no capital first letter, only for the addresses.
          inputMode={line.example ? 'email' : undefined}
          autoCapitalize={line.example ? 'none' : undefined}
          maxLength={MAIL_LINE_MAX}
          placeholder={line.example}
          value={line.value}
          onChange={(event) => onChange(event.target.value)}
        />
      </label>
      {/* Out of the label, or it would be read as part of the name of the field. */}
      {line.problem && <p className="mt-1 text-xs text-amber-100/80">{line.problem}</p>}
    </div>
  )
}

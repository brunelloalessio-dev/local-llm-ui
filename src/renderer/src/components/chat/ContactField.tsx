import { CONTACT_FIELD_MAX } from '../../../../shared/limits'
import { wellWritten } from '../../../../shared/contact'
import { useLanguage } from '../../language'
import { usePhoneCheck } from './usePhoneCheck'

/** A line of the card: which kind of field it is, its name on screen, and what is in it. */
export type ContactLine = { kind: 'text' | 'phone' | 'email'; label: string; value: string }

/**
 * One field of a contact, to correct. Under a phone number it says whether it can exist, and how it is written with
 * its prefix; under an email, whether it looks wrong.
 *
 * @param props.line the field
 * @param props.onChange takes what is written
 * @returns the field
 */
export function ContactField({ line, onChange }: { line: ContactLine; onChange: (value: string) => void }) {
  const words = useLanguage().testi.contact
  const phone = usePhoneCheck(line.kind === 'phone' ? line.value : '')
  const wrong =
    line.kind === 'email' && !wellWritten('email', line.value)
      ? words.emailBad
      : phone && phone.good === null
        ? words.phoneBad
        : ''
  return (
    <div>
      <label className="block">
        <span className="mb-1 block text-xs text-white/70">{line.label}</span>
        <input
          className="field w-full"
          type={line.kind === 'phone' ? 'tel' : line.kind === 'email' ? 'email' : 'text'}
          maxLength={CONTACT_FIELD_MAX}
          value={line.value}
          onChange={(event) => onChange(event.target.value)}
        />
      </label>
      {/* Out of the label, or it would be read as part of the name of the field. */}
      {wrong && <p className="mt-1 text-xs text-amber-100/80">{wrong}</p>}
      {phone?.good && phone.good !== line.value.trim() && (
        <p className="mt-1 text-xs text-white/70">{words.phoneGood(phone.good)}</p>
      )}
    </div>
  )
}

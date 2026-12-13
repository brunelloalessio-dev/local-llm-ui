import type { PhoneKind } from '../../../../shared/qr'
import { useLanguage } from '../../language'

/**
 * The two buttons to say which phone you have.
 *
 * @param props.selected phone selected
 * @param props.onSelect called with the one pressed
 * @returns iPhone and Android buttons
 */
export function PhoneChoice({ selected, onSelect }: { selected: PhoneKind; onSelect: (kind: PhoneKind) => void }) {
  const { testi: labels } = useLanguage()
  return (
    <div className="flex gap-1.5" role="group" aria-label={labels.telefono.quale}>
      {(['iphone', 'android'] as const).map((kind) => (
        <button
          key={kind}
          type="button"
          aria-pressed={selected === kind}
          onClick={() => onSelect(kind)}
          className={`min-h-9 py-1 rounded-full px-3 text-sm ${selected === kind ? 'tono' : 'text-white hover:bg-white/10'}`}
        >
          {kind === 'iphone' ? 'iPhone' : 'Android'}
        </button>
      ))}
    </div>
  )
}

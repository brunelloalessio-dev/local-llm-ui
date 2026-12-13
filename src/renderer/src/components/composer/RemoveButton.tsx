import { X } from 'lucide-react'
import { Hint } from '../common/Hint'

/**
 * The cross that takes an attachment off the message.
 *
 * @param props.label name read by screen readers
 * @param props.onClick removes the attachment
 * @returns the round button
 */
export function RemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Hint text={label}>
      <button type="button" onClick={onClick} aria-label={label} className="btn-icon">
        <X size={16} />
      </button>
    </Hint>
  )
}

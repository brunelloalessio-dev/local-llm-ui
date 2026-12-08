import { X } from 'lucide-react'

/**
 * The cross that takes an attachment off the message.
 *
 * @param props.label name read by screen readers
 * @param props.onClick removes the attachment
 * @returns the round button
 */
export function RemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="grid h-8 w-8 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white"
    >
      <X size={16} />
    </button>
  )
}

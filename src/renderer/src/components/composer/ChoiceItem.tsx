import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { Check } from 'lucide-react'

/**
 * One entry of a choice of the composer, with a tick if it is the chosen one.
 *
 * @param props.entry its name and, below it, an explanation shown when it says something more
 * @param props.chosen whether it is the current value
 * @param props.onPick chooses it; without it the entry cannot be chosen
 * @returns the entry of the menu
 */
export function ChoiceItem({
  entry,
  chosen,
  onPick
}: {
  entry: { label: string; hint?: string }
  chosen: boolean
  onPick?: () => void
}) {
  return (
    <DropdownMenu.Item
      disabled={!onPick}
      onSelect={onPick}
      className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 outline-none data-[disabled]:cursor-default data-[highlighted]:bg-white/10"
    >
      <span className="min-w-0 flex-1">
        <span className="block truncate">{entry.label}</span>
        {entry.hint && entry.hint !== entry.label && (
          <span className="block truncate text-xs text-white/40">{entry.hint}</span>
        )}
      </span>
      {chosen && <Check size={14} className="shrink-0 text-[#f4efe6]" />}
    </DropdownMenu.Item>
  )
}

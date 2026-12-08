import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { Check, ChevronDown } from 'lucide-react'

/**
 * A small menu of the composer, opening upwards, with a tick on the chosen entry.
 *
 * @param props.label title of the menu, also read by screen readers
 * @param props.value id of the chosen entry
 * @param props.display text on the closed button
 * @param props.disabled whether it can be opened
 * @param props.compact limits the width of the button
 * @param props.items entries; one with an empty id cannot be chosen
 * @param props.onChange called with the id picked
 * @returns the button and its menu
 */
export function ChoiceMenu({
  label,
  value,
  display,
  disabled,
  compact,
  items,
  onChange
}: {
  label: string
  value: string
  display: string
  disabled: boolean
  compact?: boolean
  items: { id: string; label: string; hint?: string }[]
  onChange: (id: string) => void
}) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          disabled={disabled}
          aria-label={label}
          className={`flex h-9 min-w-0 items-center gap-1 rounded-full px-2.5 text-xs text-[#f4efe6]/80 hover:bg-white/[0.06] disabled:opacity-40 ${compact ? 'max-w-[7.5rem]' : ''}`}
        >
          <span className="truncate">{display}</span>
          <ChevronDown size={12} className="shrink-0 text-white/40" />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          side="top"
          align="start"
          sideOffset={8}
          className="z-50 max-h-72 min-w-[220px] overflow-y-auto rounded-2xl border border-white/10 bg-[#1c1c1c] p-1 text-sm text-white shadow-xl"
        >
          <div className="px-3 pb-1 pt-2 text-[11px] uppercase tracking-wide text-white/40">{label}</div>
          {items.map((item) => (
            <DropdownMenu.Item
              key={item.id || item.label}
              disabled={!item.id}
              onSelect={() => item.id && onChange(item.id)}
              className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 outline-none data-[disabled]:cursor-default data-[highlighted]:bg-white/10"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate">{item.label}</span>
                {item.hint && item.hint !== item.label && (
                  <span className="block truncate text-xs text-white/40">{item.hint}</span>
                )}
              </span>
              {item.id === value && <Check size={14} className="shrink-0 text-[#f4efe6]" />}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}

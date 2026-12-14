import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { Check, ChevronsUpDown } from 'lucide-react'
import { useChoiceName } from './choiceName'

/**
 * Replaces the system drop-down: same frame and same list on Mac, Windows and phone.
 *
 * Its name for screen readers, and whether it takes the whole width, come from `useChoiceName`.
 *
 * @param props.value id of the chosen entry
 * @param props.options entries as [id, name] pairs
 * @param props.onChange called with the id picked
 * @returns the button and its menu
 */
export function Select({
  value,
  options,
  onChange
}: {
  value: string
  options: [id: string, name: string][]
  onChange: (id: string) => void
}) {
  const { label, wide, icon } = useChoiceName()
  const name = options.find(([id]) => id === value)?.[1] ?? value
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label={`${label}: ${name}`}
          className={`min-h-9 py-1 flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.06] pl-3.5 pr-3 text-left text-sm hover:bg-white/10 disabled:opacity-50 data-[state=open]:border-white/20 ${wide ? 'w-full' : ''}`}
        >
          <span className="flex min-w-0 items-center gap-2">
            {icon}
            <span className="truncate">{name}</span>
          </span>
          <ChevronsUpDown size={14} className="shrink-0 text-white" aria-hidden="true" />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align={wide ? 'start' : 'end'}
          sideOffset={6}
          collisionPadding={8}
          className="z-50 max-h-[var(--radix-dropdown-menu-content-available-height)] min-w-[max(12rem,var(--radix-dropdown-menu-trigger-width))] overflow-y-auto rounded-2xl border border-white/10 bg-overlay p-1 text-sm text-white shadow-xl"
        >
          <DropdownMenu.RadioGroup value={value} onValueChange={onChange}>
            {options.map(([id, option]) => (
              <DropdownMenu.RadioItem
                key={id}
                value={id}
                className="flex cursor-pointer items-center justify-between gap-4 rounded-xl px-3 py-2 outline-none data-[highlighted]:bg-white/10"
              >
                {option}
                <DropdownMenu.ItemIndicator>
                  <Check size={15} />
                </DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}

import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { Check, ChevronsUpDown } from 'lucide-react'

/**
 * Replaces the system drop-down: same frame and same list on Mac, Windows and phone.
 *
 * @param props.label what is being chosen, for screen readers
 * @param props.value id of the chosen entry
 * @param props.voci entries as [id, name] pairs
 * @param props.onChange called with the id picked
 * @param props.larga takes the whole width
 * @returns the button and its menu
 */
export function Scelta({
  label,
  value,
  voci,
  onChange,
  larga
}: {
  label: string
  value: string
  voci: [id: string, nome: string][]
  onChange: (id: string) => void
  larga?: boolean
}) {
  const nome = voci.find(([id]) => id === value)?.[1] ?? value
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label={`${label}: ${nome}`}
          className={`flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.06] py-2 pl-3.5 pr-3 text-left text-sm hover:bg-white/10 disabled:opacity-50 data-[state=open]:border-white/30 ${larga ? 'w-full' : ''}`}
        >
          <span className="truncate">{nome}</span>
          <ChevronsUpDown size={14} className="shrink-0 text-white/45" aria-hidden="true" />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align={larga ? 'start' : 'end'}
          sideOffset={6}
          collisionPadding={8}
          className="z-50 max-h-[var(--radix-dropdown-menu-content-available-height)] min-w-[max(12rem,var(--radix-dropdown-menu-trigger-width))] overflow-y-auto rounded-2xl border border-white/10 bg-[#1c1c1c] p-1 text-sm text-white shadow-xl"
        >
          <DropdownMenu.RadioGroup value={value} onValueChange={onChange}>
            {voci.map(([id, voce]) => (
              <DropdownMenu.RadioItem
                key={id}
                value={id}
                className="flex cursor-pointer items-center justify-between gap-4 rounded-xl px-3 py-2 outline-none data-[highlighted]:bg-white/10"
              >
                {voce}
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

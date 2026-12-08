import type { ReactNode } from 'react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'

/**
 * The open part of a choice of the composer: a titled list that opens upwards.
 *
 * @param props.title shown on top of the entries
 * @param props.children the entries, one `ChoiceItem` each
 * @returns the floating list
 */
export function ChoiceList({ title, children }: { title: string; children: ReactNode }) {
  return (
    <DropdownMenu.Portal>
      <DropdownMenu.Content
        side="top"
        align="start"
        sideOffset={8}
        className="z-50 max-h-72 min-w-[220px] overflow-y-auto rounded-2xl border border-white/10 bg-[#1c1c1c] p-1 text-sm text-white shadow-xl"
      >
        <div className="px-3 pb-1 pt-2 text-[11px] uppercase tracking-wide text-white/40">{title}</div>
        {children}
      </DropdownMenu.Content>
    </DropdownMenu.Portal>
  )
}

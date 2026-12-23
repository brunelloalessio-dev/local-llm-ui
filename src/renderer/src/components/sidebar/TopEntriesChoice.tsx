import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { Check, ChevronLeft } from 'lucide-react'
import { useLanguage } from '../../language'
import { MENU_ITEM } from './menuStyles'
import { setTopEntry, useTopEntries } from './topEntriesStore'
import type { HeadEntry } from './useHeadEntries'

/**
 * The choice of the entries kept in sight, in place of the lines of «More». Each click counts at once, and the menu
 * stays open for the next one.
 *
 * @param props.entries every entry this device has
 * @param props.back returns to the entries
 * @returns the lines of the menu
 */
export function TopEntriesChoice({ entries, back }: { entries: HeadEntry[]; back: () => void }) {
  const { testi } = useLanguage()
  const top = useTopEntries()
  return (
    <>
      <DropdownMenu.Item
        className={MENU_ITEM}
        onSelect={(event) => {
          event.preventDefault()
          back()
        }}
      >
        <ChevronLeft size={14} />
        {testi.chat.menuBack}
      </DropdownMenu.Item>
      <DropdownMenu.Separator className="my-1 h-px bg-white/10" />
      {entries.map(({ id, icon: Icon, label }) => (
        <DropdownMenu.CheckboxItem
          key={id}
          className={MENU_ITEM}
          checked={top.includes(id)}
          onCheckedChange={(inSight) => setTopEntry(id, inSight)}
          onSelect={(event) => event.preventDefault()}
        >
          <Icon size={14} />
          <span className="truncate">{label}</span>
          <DropdownMenu.ItemIndicator className="ml-auto">
            <Check size={14} />
          </DropdownMenu.ItemIndicator>
        </DropdownMenu.CheckboxItem>
      ))}
    </>
  )
}

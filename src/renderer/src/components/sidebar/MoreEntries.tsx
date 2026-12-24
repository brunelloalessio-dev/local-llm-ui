import { useRef, useState } from 'react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { Ellipsis, Pin } from 'lucide-react'
import { useLanguage } from '../../language'
import { HEAD_ENTRY, MENU, MENU_ITEM } from './menuStyles'
import { TopEntriesChoice } from './TopEntriesChoice'
import { useTopEntries } from './topEntriesStore'
import type { HeadEntry } from './useHeadEntries'

/**
 * «More» at the top of the sidebar: the entries not kept in sight, and the choice of which ones are. When something
 * waits in them, the row says how much in all.
 *
 * @param props.entries every entry this device has
 * @param props.onOpenChange told when the menu opens and closes
 * @returns the row and its menu
 */
export function MoreEntries({
  entries,
  onOpenChange
}: {
  entries: HeadEntry[]
  onOpenChange: (open: boolean) => void
}) {
  const labels = useLanguage().testi.barra
  const top = useTopEntries()
  const rest = entries.filter((entry) => !top.includes(entry.id))
  const waiting = rest.filter((entry) => entry.count)
  const [choosing, setChoosing] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  /** The entry just picked, until the menu is gone. */
  const picked = useRef<(() => void) | null>(null)
  return (
    <DropdownMenu.Root
      onOpenChange={(open) => {
        setChoosing(false)
        onOpenChange(open)
      }}
    >
      <DropdownMenu.Trigger ref={trigger} className={`${HEAD_ENTRY} data-[state=open]:bg-white/10`}>
        <Ellipsis size={16} strokeWidth={1.75} />
        <span className="truncate">{labels.more}</span>
        {waiting.length > 0 && (
          <span className="ml-auto text-xs tabular-nums text-white/70">
            {/* Read aloud, a sum alone would not say of what. */}
            <span className="sr-only">{waiting.map(({ label, count }) => `${label} ${count}`).join(', ')}</span>
            <span aria-hidden="true">{waiting.reduce((sum, { count = 0 }) => sum + count, 0)}</span>
          </span>
        )}
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="start"
          sideOffset={4}
          // ! A sheet gives the focus back to what had it when it opened: opened from a line of the menu, which is
          // gone by then, it would give it to nobody. So the menu closes first, and the row has the focus.
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            trigger.current?.focus()
            picked.current?.()
            picked.current = null
          }}
          className={`${MENU} max-h-[var(--radix-dropdown-menu-content-available-height)] min-w-[var(--radix-dropdown-menu-trigger-width)] overflow-y-auto`}
        >
          {choosing ? (
            <TopEntriesChoice entries={entries} back={() => setChoosing(false)} />
          ) : (
            <>
              {rest.map(({ id, icon: Icon, label, count, run }) => (
                <DropdownMenu.Item key={id} className={MENU_ITEM} onSelect={() => void (picked.current = run)}>
                  <Icon size={14} />
                  <span className="truncate">{label}</span>
                  {count && <span className="ml-auto text-xs tabular-nums text-white/70">{count}</span>}
                </DropdownMenu.Item>
              ))}
              {rest.length > 0 && <DropdownMenu.Separator className="my-1 h-px bg-white/10" />}
              <DropdownMenu.Item
                className={MENU_ITEM}
                onSelect={(event) => {
                  event.preventDefault()
                  setChoosing(true)
                }}
              >
                <Pin size={14} />
                {labels.chooseTop}
              </DropdownMenu.Item>
            </>
          )}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}

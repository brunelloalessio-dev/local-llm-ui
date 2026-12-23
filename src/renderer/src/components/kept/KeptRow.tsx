import { useState } from 'react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import {
  ChartColumn,
  FilePenLine,
  FileSpreadsheet,
  MoreHorizontal,
  Table2,
  TextCursorInput,
  Trash2
} from 'lucide-react'
import type { KeptEntry } from '../../../../shared/kept'
import { KEPT_NAME_MAX } from '../../../../shared/limits'
import { useLanguage } from '../../language'
import { Hint } from '../common/Hint'
import { MENU, MENU_ITEM } from '../sidebar/menuStyles'
import type { Collection } from './useCollection'

const ICONS = { text: FilePenLine, sheet: FileSpreadsheet, table: Table2, chart: ChartColumn }

/**
 * One kept thing: its name, what it is, when it changed and the chat it comes from. A tap opens it; the dots
 * rename it or take it out.
 *
 * @param props.entry the thing
 * @param props.collection what can be done to it
 * @returns the row
 */
export function KeptRow({ entry, collection }: { entry: KeptEntry; collection: Collection }) {
  const { lingua, testi } = useLanguage()
  const words = testi.kept
  // The name being written, or null when it is not being changed.
  const [draft, setDraft] = useState<string | null>(null)
  const Icon = ICONS[entry.kind]
  const day = new Date(entry.at).toLocaleDateString(lingua, { day: 'numeric', month: 'long', year: 'numeric' })

  if (draft !== null)
    return (
      <li className="py-1.5">
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            setDraft(null)
            void collection.rename(entry.id, draft)
          }}
        >
          <input
            autoFocus
            className="field min-w-0 flex-1"
            aria-label={words.newName}
            maxLength={KEPT_NAME_MAX}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          <button type="submit" className="btn btn-outline">
            {words.rename}
          </button>
        </form>
      </li>
    )
  return (
    <li className="flex items-center gap-1">
      <button
        type="button"
        onClick={() => void collection.open(entry.id)}
        className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-white/5"
      >
        <Icon size={18} strokeWidth={1.75} className="shrink-0" aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm">{entry.name}</span>
          <span className="block truncate text-xs text-white/70">
            {[words.one[entry.kind], day, entry.chat && words.from(entry.chat)].filter(Boolean).join(' · ')}
          </span>
        </span>
      </button>
      <DropdownMenu.Root>
        <Hint text={words.actions(entry.name)}>
          <DropdownMenu.Trigger asChild>
            <button type="button" aria-label={words.actions(entry.name)} className="btn-icon shrink-0">
              <MoreHorizontal size={16} />
            </button>
          </DropdownMenu.Trigger>
        </Hint>
        <DropdownMenu.Portal>
          <DropdownMenu.Content align="end" sideOffset={4} className={MENU}>
            <DropdownMenu.Item className={MENU_ITEM} onSelect={() => setDraft(entry.name)}>
              <TextCursorInput size={14} />
              {words.rename}
            </DropdownMenu.Item>
            <DropdownMenu.Item
              className={`${MENU_ITEM} text-red-300`}
              onSelect={() => {
                if (window.confirm(words.confirm(entry.name))) void collection.takeAway(entry.id)
              }}
            >
              <Trash2 size={14} />
              {words.takeAway}
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </li>
  )
}

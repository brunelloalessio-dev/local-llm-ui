import { useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import type { TrashLine } from '../../../../shared/trash'
import { useLanguage } from '../../language'
import { CloseSheetContext } from '../common/closeSheet'
import { TrashSheet } from './TrashSheet'
import { useChatList } from './sidebarState'

/**
 * The «Cestino (n)» entry at the foot of the sidebar; it shows only when the bin holds a chat,
 * and opens the sheet of the bin. No props.
 *
 * @returns the entry, or nothing
 */
export function TrashButton() {
  const words = useLanguage().testi.barra.trash
  const { conversations } = useChatList()
  const [lines, setLines] = useState<TrashLine[]>([])
  const [open, setOpen] = useState(false)

  // Read again whenever the list of chats changes: a deletion or a restore is what changes the bin.
  useEffect(() => {
    void window.lume
      .leggiCestino()
      .then(setLines)
      .catch(() => undefined)
  }, [conversations.length])

  if (lines.length === 0 && !open) return null
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm text-white/70 hover:bg-white/10"
      >
        <Trash2 size={15} strokeWidth={1.75} />
        {words.entry(lines.length)}
      </button>
      {open && (
        <CloseSheetContext.Provider value={() => setOpen(false)}>
          <TrashSheet lines={lines} onChange={setLines} />
        </CloseSheetContext.Provider>
      )}
    </>
  )
}

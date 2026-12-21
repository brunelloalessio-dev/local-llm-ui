import { useContext } from 'react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { ChevronDown, Table2 } from 'lucide-react'
import type { Attachment } from '../../../../shared/types'
import { attachedSheets, type AttachedSheet } from '../../../../shared/sheetOpen'
import { useLanguage } from '../../language'
import { OpenChatContext } from '../chat/conversation'
import { openSheet } from '../sheet/sheetStore'

/**
 * «Open as sheet» for an attached Excel or CSV: a button, or a menu with the names when the file has several sheets.
 *
 * @param props.doc the attachment
 * @param props.onOpen called before the sheet opens, to close what is on top of the chat
 * @returns the button, or nothing for a file that is not a spreadsheet
 */
export function OpenAsSheet({ doc, onOpen }: { doc: Attachment; onOpen: () => void }) {
  const label = useLanguage().testi.chat.sheet.openFile
  const chatId = useContext(OpenChatContext)?.conversation?.id
  const sheets = attachedSheets(doc)
  if (!sheets.length) return null

  /** Opens one of the sheets. */
  const open = (sheet: AttachedSheet) => {
    onOpen()
    openSheet(sheet.name, sheet.rows, { cut: doc.tagliato === true, formulas: !/\.csv$/i.test(doc.nome), chatId })
  }

  if (sheets.length === 1)
    return (
      <button type="button" onClick={() => open(sheets[0])} className="btn btn-outline gap-2">
        <Table2 size={15} aria-hidden="true" />
        {label}
      </button>
    )
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button type="button" className="btn btn-outline gap-2">
          <Table2 size={15} aria-hidden="true" />
          {label}
          <ChevronDown size={14} aria-hidden="true" />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="start"
          sideOffset={6}
          className="z-[60] max-h-72 min-w-48 overflow-y-auto rounded-xl border border-white/10 bg-overlay p-1 shadow-xl"
        >
          {sheets.map((sheet, index) => (
            <DropdownMenu.Item
              key={index}
              onSelect={() => open(sheet)}
              className="flex min-h-9 cursor-default items-center rounded-lg px-3 text-sm text-white outline-none data-[highlighted]:bg-white/10"
            >
              {sheet.name}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}

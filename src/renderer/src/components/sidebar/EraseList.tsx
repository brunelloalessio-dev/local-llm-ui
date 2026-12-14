import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { ChevronLeft, Eraser } from 'lucide-react'
import type { Conversation } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { MENU_ITEM } from './menuStyles'
import { useRowCommands } from './sidebarState'

/**
 * The question before erasing a chat for good. It takes the place of the chat's menu, so a stray click
 * on «Cancella tutto…» never erases anything.
 *
 * @param props.conversation the chat to erase
 * @param props.back returns to the chat's menu
 * @returns the lines of the menu
 */
export function EraseList({ conversation, back }: { conversation: Conversation; back: () => void }) {
  const { testi } = useLanguage()
  const { onEraseAll } = useRowCommands()
  return (
    <>
      <DropdownMenu.Item
        className={`${MENU_ITEM} text-white`}
        onSelect={(event) => {
          event.preventDefault()
          back()
        }}
      >
        <ChevronLeft size={14} />
        {testi.chat.menuBack}
      </DropdownMenu.Item>
      <DropdownMenu.Separator className="my-1 h-px bg-white/10" />
      <DropdownMenu.Label className="max-w-64 px-3 py-1.5 text-xs text-white/70">
        {testi.barra.cancellaNota}
      </DropdownMenu.Label>
      <DropdownMenu.Item className={`${MENU_ITEM} text-red-300`} onSelect={() => onEraseAll(conversation.id)}>
        <Eraser size={14} />
        {testi.barra.cancellaVai}
      </DropdownMenu.Item>
    </>
  )
}

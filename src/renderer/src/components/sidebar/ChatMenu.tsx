import { useRef, useState } from 'react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { MoreHorizontal } from 'lucide-react'
import type { Conversation } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { ChatMenuItems } from './ChatMenuItems'
import { DOTS_BUTTON, MENU } from './menuStyles'
import { EraseList } from './EraseList'
import { MergeList } from './MergeList'
import { MoveList } from './MoveList'
import { showTagNames } from './tagNamesStore'
import { Hint } from '../common/Hint'
import type { ChatList } from './ChatMenuItems'

/**
 * The three dots of a chat: pin, rename, move to a project, add another chat, delete.
 *
 * @param props.conversation the chat it acts on
 * @returns the button and its menu
 */
export function ChatMenu({ conversation }: { conversation: Conversation }) {
  const labels = useLanguage().testi.barra
  const [list, setList] = useState<ChatList | null>(null)
  const dots = useRef<HTMLButtonElement>(null)
  /** «Name the colours» was picked, until the menu is gone. */
  const naming = useRef(false)
  return (
    <DropdownMenu.Root onOpenChange={() => setList(null)}>
      <Hint text={labels.azioni}>
        <DropdownMenu.Trigger asChild>
          <button ref={dots} type="button" aria-label={labels.azioni} className={`mr-1 ${DOTS_BUTTON}`}>
            <MoreHorizontal size={16} />
          </button>
        </DropdownMenu.Trigger>
      </Hint>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={4}
          // ! The sheet of the names opens once the menu is gone and the dots have the focus back: opened before, it
          // would give the focus back to a line that is no longer there.
          onCloseAutoFocus={(event) => {
            if (!naming.current) return
            naming.current = false
            event.preventDefault()
            dots.current?.focus()
            showTagNames(true)
          }}
          className={`${MENU} max-h-[var(--radix-dropdown-menu-content-available-height)] overflow-y-auto`}
        >
          {list === 'move' ? (
            <MoveList conversation={conversation} back={() => setList(null)} />
          ) : list === 'merge' ? (
            <MergeList conversation={conversation} back={() => setList(null)} />
          ) : list === 'erase' ? (
            <EraseList conversation={conversation} back={() => setList(null)} />
          ) : (
            <ChatMenuItems
              conversation={conversation}
              open={(next) => (next === 'names' ? (naming.current = true) : setList(next))}
            />
          )}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}

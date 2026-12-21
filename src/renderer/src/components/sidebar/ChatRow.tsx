import { memo, type MouseEvent } from 'react'
import { Ghost, Pin } from 'lucide-react'
import type { Conversation } from '../../../../shared/types'
import { parseChatSearch } from '../../../../shared/chatSearch'
import { opensBeside } from '../../../../shared/sideChat'
import { useLanguage } from '../../language'
import { computerLine } from '../chat/computerLine'
import { excerpt } from './chatList'
import { TAG_DOT } from './tagStyles'
import { ChatMenu } from './ChatMenu'
import { Grip } from '../common/Grip'
import { SortableRow } from '../common/SortableRow'
import { asksBeside, CHAT_DRAG } from './chatDrag'
import { DraftMark } from './DraftMark'
import { useListView } from './listView'
import { useChatList, useRowCommands } from './sidebarState'

/**
 * One chat of the list, with its menu, and a grip when it is a pinned one that can be moved; while renaming, a text field instead.
 *
 * @param props.conversation chat to show
 * @returns the list item
 */
// The row does not show the text being written. With a stable chat and stable commands it skips
// the token, instead of rebuilding its menu on every one.
export const ChatRow = memo(function ChatRow({ conversation }: { conversation: Conversation }) {
  const all = useLanguage().testi
  const labels = all.barra
  const { activeId, answeringId } = useChatList()
  const { onSelect, onRename, onBeside } = useRowCommands()
  const { query, renaming, setRenaming } = useListView()
  const needle = parseChatSearch(query).words
  const active = conversation.id === activeId
  const snippet =
    needle && !conversation.title.toLocaleLowerCase('it').includes(needle) ? excerpt(conversation, needle) : ''

  /** Saves the title written in the field and goes back to the row. @param title what was written */
  function save(title: string) {
    onRename(conversation.id, title)
    setRenaming(null)
  }

  /** Opens the chat, or puts it to the side when the command key is down. */
  const choose = (event: MouseEvent) =>
    asksBeside(event) && opensBeside(conversation, activeId)
      ? onBeside(conversation.id)
      : onSelect(conversation.id, snippet ? needle : '')

  return (
    <SortableRow
      rowId={conversation.id}
      draggable={renaming?.id !== conversation.id}
      onDragStart={(event) => {
        event.dataTransfer.setData(CHAT_DRAG, conversation.id)
        event.dataTransfer.effectAllowed = 'move'
      }}
    >
      {renaming?.id === conversation.id ? (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            save(renaming.draft)
          }}
        >
          <input
            autoFocus
            value={renaming.draft}
            onChange={(event) => setRenaming({ id: conversation.id, draft: event.target.value })}
            onBlur={() => save(renaming.draft)}
            className="w-full rounded-lg border border-white/20 bg-surface px-2.5 py-2 text-sm outline-none"
            aria-label={labels.nuovoTitolo}
          />
        </form>
      ) : (
        <div
          className={`group flex items-center rounded-lg ${
            active ? 'bg-white/10 text-white' : 'text-white hover:bg-white/[0.06]'
          }`}
        >
          <Grip name={computerLine(conversation.title, all.chat)} />
          <button
            type="button"
            onClick={choose}
            onDoubleClick={() => setRenaming({ id: conversation.id, draft: conversation.title })}
            className="press flex min-w-0 flex-1 flex-col items-start px-3 py-3 text-left text-base md:px-2.5 md:py-2 md:text-sm"
            aria-label={conversation.fissata ? labels.fissata(conversation.title) : undefined}
          >
            <span className="flex w-full min-w-0 items-center gap-1.5">
              {conversation.tag && (
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${TAG_DOT[conversation.tag]}`}
                  role="img"
                  aria-label={all.barra.colori[conversation.tag]}
                />
              )}
              {conversation.fissata && <Pin size={12} className="shrink-0 text-cream" aria-hidden />}
              {conversation.temporary && <Ghost size={12} className="shrink-0 text-ghost" aria-hidden />}
              <span className="truncate">{computerLine(conversation.title, all.chat)}</span>
              <DraftMark chatId={conversation.id} />
            </span>
            {snippet && <span className="mt-0.5 w-full truncate text-xs text-white/70">{snippet}</span>}
          </button>
          {answeringId === conversation.id && (
            <span
              className="mr-1 h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-white"
              aria-label={labels.inGenerazione}
            />
          )}
          <ChatMenu conversation={conversation} />
        </div>
      )}
    </SortableRow>
  )
})

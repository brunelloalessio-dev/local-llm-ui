import { Menu, Search, Share, SquarePen } from 'lucide-react'
import type { Dispatch, SetStateAction } from 'react'
import type { Conversation } from '../../../../shared/types'
import { FindBar } from './FindBar'

/**
 * The buttons above a chat, one bar for the computer and one for the phone, with the find field.
 *
 * @param props.conversation the open chat, or null for a new one
 * @param props.busy true while an answer is being written (sharing is off meanwhile)
 * @param props.findText the searched text
 * @param props.setFindText changes the searched text
 * @param props.findOpen whether the find field is open
 * @param props.setFindOpen opens or closes the find field
 * @param props.matches positions of the messages that match
 * @param props.cursor which of those matches is current, counted from 0
 * @param props.goToMatch moves among the matches: -1 back, 1 forward
 * @param props.shareChat shares the whole chat
 * @param props.onNew starts a new chat
 * @param props.onOpenMenu opens the list of chats (phone only)
 * @returns both bars; CSS shows the one that fits the screen
 */
export function ChatToolbar({
  conversation,
  busy,
  findText,
  setFindText,
  findOpen,
  setFindOpen,
  matches,
  cursor,
  goToMatch,
  shareChat,
  onNew,
  onOpenMenu
}: {
  conversation: Conversation | null
  busy: boolean
  findText: string
  setFindText: (value: string) => void
  findOpen: boolean
  setFindOpen: Dispatch<SetStateAction<boolean>>
  matches: number[]
  cursor: number
  goToMatch: (direction: number) => void
  shareChat: () => void
  onNew: () => void
  onOpenMenu: () => void
}) {
  return (
    <>
      <div className="app-drag hidden h-[52px] shrink-0 items-center justify-end gap-1 pr-3 md:flex">
        <button
          type="button"
          onClick={shareChat}
          disabled={!conversation?.messages.length || busy}
          aria-label="Condividi la chat"
          className="app-no-drag press grid h-9 w-9 place-items-center rounded-full text-white/80 hover:bg-white/10 hover:text-white disabled:opacity-30"
        >
          <Share size={18} />
        </button>
        <button
          type="button"
          onClick={() => setFindOpen((open) => !open)}
          aria-label="Cerca in questa chat"
          aria-pressed={findOpen}
          className="app-no-drag press grid h-9 w-9 place-items-center rounded-full text-white/80 hover:bg-white/10 hover:text-white"
        >
          <Search size={18} />
        </button>
        <button
          type="button"
          onClick={onNew}
          aria-label="Nuova chat"
          className="app-no-drag press grid h-9 w-9 place-items-center rounded-full text-white/80 hover:bg-white/10 hover:text-white"
        >
          <SquarePen size={18} />
        </button>
      </div>
      {findOpen && (
        <div className="hidden border-b border-white/[0.06] px-4 py-2 md:block">
          <FindBar
            value={findText}
            onChange={setFindText}
            position={matches.length ? Math.min(cursor, matches.length - 1) + 1 : 0}
            total={matches.length}
            onPrev={() => goToMatch(-1)}
            onNext={() => goToMatch(1)}
            onClose={() => {
              setFindOpen(false)
              setFindText('')
            }}
          />
        </div>
      )}
      <header className="sticky top-0 shrink-0 border-b border-white/[0.06] bg-[#0c0c0c] pt-[env(safe-area-inset-top)] md:hidden">
        {findOpen ? (
          <div className="flex h-14 items-center gap-1 px-2">
            <FindBar
              value={findText}
              onChange={setFindText}
              position={matches.length ? Math.min(cursor, matches.length - 1) + 1 : 0}
              total={matches.length}
              onPrev={() => goToMatch(-1)}
              onNext={() => goToMatch(1)}
              onClose={() => {
                setFindOpen(false)
                setFindText('')
              }}
            />
          </div>
        ) : (
          <div className="flex h-14 items-center px-1">
            <button
              type="button"
              onClick={onOpenMenu}
              aria-label="Conversazioni"
              className="press grid h-11 w-11 place-items-center rounded-full text-white"
            >
              <Menu size={22} />
            </button>
            <h1 className="min-w-0 flex-1 truncate text-center text-[15px] font-medium">{conversation?.title || 'Fioca'}</h1>
            <button
              type="button"
              onClick={shareChat}
              disabled={!conversation?.messages.length || busy}
              aria-label="Condividi la chat"
              className="press grid h-11 w-11 place-items-center rounded-full text-white disabled:opacity-30"
            >
              <Share size={20} />
            </button>
            <button
              type="button"
              onClick={() => setFindOpen(true)}
              aria-label="Cerca in questa chat"
              className="press grid h-11 w-11 place-items-center rounded-full text-white"
            >
              <Search size={20} />
            </button>
            <button
              type="button"
              onClick={onNew}
              aria-label="Nuova chat"
              className="press grid h-11 w-11 place-items-center rounded-full text-white"
            >
              <SquarePen size={20} />
            </button>
          </div>
        )}
      </header>
    </>
  )
}

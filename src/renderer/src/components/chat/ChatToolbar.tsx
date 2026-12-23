import { Menu, Search, SquarePen } from 'lucide-react'
import { CodingBar } from '../coding/CodingBar'
import { BookmarksChip } from './BookmarksChip'
import { FindBar } from '../common/FindBar'
import { MoreMenu } from './MoreMenu'
import { computerLine } from './computerLine'
import { useChatCommands, useOpenChat } from './conversation'
import { useFind } from './useFindInChat'
import { useLanguage } from '../../language'
import { ShowSidebarButton } from '../sidebar/ShowSidebarButton'
import { Hint } from '../common/Hint'
import { commandKeys } from '../common/shortcutKeys'

/**
 * The buttons above a chat, one bar for the computer and one for the phone, with the find field.
 *
 * @param props.onShare shares the whole chat
 * @returns both bars; CSS shows the one that fits the screen
 */
export function ChatToolbar({ onShare }: { onShare: () => void }) {
  const { conversation } = useOpenChat()
  const { onNew, onOpenMenu } = useChatCommands()
  const { open: findOpen, setOpen: setFindOpen } = useFind()
  const all = useLanguage().testi
  const labels = all.chat
  // In a browser the same keys open a browser window: there is no shortcut to show.
  const newChatKeys = window.lume.kind === 'remote' ? undefined : commandKeys('N')
  return (
    <>
      <div className="app-drag hidden h-[52px] shrink-0 items-center justify-end gap-1 pr-3 md:flex">
        <ShowSidebarButton />
        <div className="flex min-w-0 flex-1 items-center pl-4">
          <CodingBar />
        </div>
        <BookmarksChip />
        <Hint text={labels.find} keys={commandKeys('F')}>
          <button
            type="button"
            onClick={() => setFindOpen((open) => !open)}
            aria-label={labels.find}
            aria-pressed={findOpen}
            className="app-no-drag press grid h-9 w-9 place-items-center rounded-full text-white hover:bg-white/10"
          >
            <Search size={18} />
          </button>
        </Hint>
        <MoreMenu onShare={onShare} />
        <Hint text={labels.newChat} keys={newChatKeys}>
          <button
            type="button"
            onClick={onNew}
            aria-label={labels.newChat}
            className="app-no-drag press grid h-9 w-9 place-items-center rounded-full text-white hover:bg-white/10"
          >
            <SquarePen size={18} />
          </button>
        </Hint>
      </div>
      {findOpen && (
        <div className="hidden border-b border-white/[0.06] px-4 py-2 md:block">
          <FindBar />
        </div>
      )}
      <header className="sticky top-0 shrink-0 border-b border-white/[0.06] bg-surface pt-[env(safe-area-inset-top)] md:hidden">
        {findOpen ? (
          <div className="flex h-14 items-center gap-1 px-2">
            <FindBar />
          </div>
        ) : (
          <div className="flex h-14 items-center px-1">
            <Hint text={labels.chats}>
              <button
                type="button"
                onClick={onOpenMenu}
                aria-label={labels.chats}
                className="press grid h-11 w-11 place-items-center rounded-full text-white"
              >
                <Menu size={22} />
              </button>
            </Hint>
            <h1 className="min-w-0 flex-1 truncate text-center text-ui font-medium">
              {conversation?.title ? computerLine(conversation.title, labels) : 'Fioca'}
            </h1>
            <MoreMenu onShare={onShare} phone />
            <Hint text={labels.newChat} keys={newChatKeys}>
              <button
                type="button"
                onClick={onNew}
                aria-label={labels.newChat}
                className="press grid h-11 w-11 place-items-center rounded-full text-white"
              >
                <SquarePen size={20} />
              </button>
            </Hint>
          </div>
        )}
        {conversation?.repoId && !findOpen && (
          <div className="px-3 pb-2">
            <CodingBar />
          </div>
        )}
      </header>
    </>
  )
}

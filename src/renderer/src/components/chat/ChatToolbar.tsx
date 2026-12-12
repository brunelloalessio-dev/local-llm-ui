import { CodeXml, Ghost, Menu, Search, Share, SquarePen } from 'lucide-react'
import { CodingBar } from '../coding/CodingBar'
import { setCodingView, useCodingView } from '../coding/codingState'
import { FindBar } from './FindBar'
import { PrivacyButton } from './PrivacyButton'
import { computerLine } from './computerLine'
import { useChatCommands, useOpenChat } from './conversation'
import { useFind } from './useFindInChat'
import { useLanguage } from '../../language'

/**
 * The buttons above a chat, one bar for the computer and one for the phone, with the find field.
 *
 * @param props.onShare shares the whole chat
 * @returns both bars; CSS shows the one that fits the screen
 */
export function ChatToolbar({ onShare }: { onShare: () => void }) {
  const { conversation, busy } = useOpenChat()
  const { onNew, onNewTemporary, onOpenMenu } = useChatCommands()
  const { open: findOpen, setOpen: setFindOpen } = useFind()
  const all = useLanguage().testi
  const labels = all.chat
  const coding = useCodingView()
  return (
    <>
      <div className="app-drag hidden h-[52px] shrink-0 items-center justify-end gap-1 pr-3 md:flex">
        <div className="flex min-w-0 flex-1 items-center pl-4">
          <CodingBar />
        </div>
        <PrivacyButton />
        <button
          type="button"
          onClick={onShare}
          disabled={!conversation?.messages.length || busy}
          aria-label={labels.share}
          className="app-no-drag press grid h-9 w-9 place-items-center rounded-full text-white/70 hover:bg-white/10 hover:text-white disabled:opacity-30"
        >
          <Share size={18} />
        </button>
        <button
          type="button"
          onClick={() => setFindOpen((open) => !open)}
          aria-label={labels.find}
          aria-pressed={findOpen}
          className="app-no-drag press grid h-9 w-9 place-items-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
        >
          <Search size={18} />
        </button>
        <button
          type="button"
          onClick={() => setCodingView(!coding)}
          aria-label={all.coding.header.codeButton}
          title={all.coding.header.codeButton}
          aria-pressed={coding}
          className={`app-no-drag press grid h-9 w-9 place-items-center rounded-full hover:bg-white/10 ${
            coding ? 'bg-white/10 text-white' : 'text-white/70 hover:text-white'
          }`}
        >
          <CodeXml size={18} />
        </button>
        <button
          type="button"
          onClick={onNewTemporary}
          aria-label={all.barra.chatTemporanea}
          title={all.barra.chatTemporanea}
          className="app-no-drag press grid h-9 w-9 place-items-center rounded-full text-ghost hover:bg-white/10"
        >
          <Ghost size={18} />
        </button>
        <button
          type="button"
          onClick={onNew}
          aria-label={labels.newChat}
          className="app-no-drag press grid h-9 w-9 place-items-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
        >
          <SquarePen size={18} />
        </button>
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
            <button
              type="button"
              onClick={onOpenMenu}
              aria-label={labels.chats}
              className="press grid h-11 w-11 place-items-center rounded-full text-white"
            >
              <Menu size={22} />
            </button>
            <h1 className="min-w-0 flex-1 truncate text-center text-ui font-medium">
              {conversation?.title ? computerLine(conversation.title, labels) : 'Fioca'}
            </h1>
            <PrivacyButton />
            <button
              type="button"
              onClick={onShare}
              disabled={!conversation?.messages.length || busy}
              aria-label={labels.share}
              className="press grid h-11 w-11 place-items-center rounded-full text-white disabled:opacity-30"
            >
              <Share size={20} />
            </button>
            <button
              type="button"
              onClick={() => setFindOpen(true)}
              aria-label={labels.find}
              className="press grid h-11 w-11 place-items-center rounded-full text-white"
            >
              <Search size={20} />
            </button>
            <button
              type="button"
              onClick={onNewTemporary}
              aria-label={all.barra.chatTemporanea}
              className="press grid h-11 w-11 place-items-center rounded-full text-ghost"
            >
              <Ghost size={20} />
            </button>
            <button
              type="button"
              onClick={onNew}
              aria-label={labels.newChat}
              className="press grid h-11 w-11 place-items-center rounded-full text-white"
            >
              <SquarePen size={20} />
            </button>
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

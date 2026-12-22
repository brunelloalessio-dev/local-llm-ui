import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { CodeXml, Ghost, Languages, Lock, MoreHorizontal, Search, Share } from 'lucide-react'
import { showFace } from '../face/faceStore'
import { isHomeAddress } from '../../../../shared/modelLocation'
import { useLanguage } from '../../language'
import { setCodingView, useCodingView } from '../coding/codingState'
import { Hint } from '../common/Hint'
import { usePopover } from '../common/usePopover'
import { MENU_ITEM } from '../sidebar/menuStyles'
import { useChatChoices, useChatCommands, useOpenChat } from './conversation'
import { PrivacyPanel } from './PrivacyPanel'
import { useFind } from './useFindInChat'

/**
 * The «⋯» of the bar above a chat, with the actions that are not needed every day: share, temporary
 * chat, what stays on the computer. On the phone it also holds the search, on the computer the
 * Coding half of the sidebar. A dot says that something of this chat leaves for the internet: the model, or an automation's result.
 *
 * @param props.onShare shares the whole chat
 * @param props.phone true in the phone's bar
 * @returns the button, its menu and, when asked, the box of what stays on the computer
 */
export function MoreMenu({ onShare, phone = false }: { onShare: () => void; phone?: boolean }) {
  const all = useLanguage().testi
  const labels = all.chat
  const { conversation, busy, toTelegram } = useOpenChat()
  const { external } = useChatChoices()
  const { onNewTemporary } = useChatCommands()
  const { setOpen: setFindOpen } = useFind()
  const coding = useCodingView()
  const { open, setOpen, box } = usePopover()
  const online = (external !== null && !isHomeAddress(external)) || toTelegram
  return (
    <div ref={box} className="app-no-drag relative">
      <DropdownMenu.Root>
        <Hint text={labels.moreActions}>
          <DropdownMenu.Trigger asChild>
            <button
              type="button"
              aria-label={labels.moreActions}
              className="press relative grid h-11 w-11 place-items-center rounded-full text-white hover:bg-white/10 md:h-9 md:w-9"
            >
              <MoreHorizontal size={20} />
              {online && <span className="absolute right-2 top-2 size-1.5 rounded-full bg-accent" />}
            </button>
          </DropdownMenu.Trigger>
        </Hint>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="end"
            sideOffset={6}
            className="z-30 w-64 rounded-xl border border-white/10 bg-overlay p-1 text-sm shadow-xl"
          >
            {phone && (
              <DropdownMenu.Item className={MENU_ITEM} onSelect={() => setFindOpen(true)}>
                <Search size={16} aria-hidden="true" />
                {labels.find}
              </DropdownMenu.Item>
            )}
            <DropdownMenu.Item
              className={`${MENU_ITEM} data-[disabled]:opacity-30`}
              disabled={!conversation?.messages.length || busy}
              onSelect={onShare}
            >
              <Share size={16} aria-hidden="true" />
              {labels.share}
            </DropdownMenu.Item>
            <DropdownMenu.Item className={MENU_ITEM} onSelect={onNewTemporary}>
              <Ghost size={16} className="text-ghost" aria-hidden="true" />
              {all.barra.chatTemporanea}
            </DropdownMenu.Item>
            <DropdownMenu.Item className={MENU_ITEM} onSelect={() => showFace(true)}>
              <Languages size={16} aria-hidden="true" />
              {all.face.title}
            </DropdownMenu.Item>
            {!phone && (
              <DropdownMenu.Item className={MENU_ITEM} onSelect={() => setCodingView(!coding)}>
                <CodeXml size={16} aria-hidden="true" />
                {all.coding.header.codeButton}
              </DropdownMenu.Item>
            )}
            <DropdownMenu.Separator className="my-1 h-px bg-white/10" />
            <DropdownMenu.Item className={MENU_ITEM} onSelect={() => setOpen(true)}>
              <Lock size={16} className={online ? 'text-accent' : ''} aria-hidden="true" />
              {labels.privacy.button}
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
      {open && (
        <div
          role="dialog"
          aria-label={labels.privacy.button}
          className="absolute right-0 top-full z-30 mt-1 w-72 rounded-2xl border border-white/10 bg-surface p-3 text-xs leading-5 shadow-lg"
        >
          <PrivacyPanel />
        </div>
      )}
    </div>
  )
}

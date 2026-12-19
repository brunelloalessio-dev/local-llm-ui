import * as Tooltip from '@radix-ui/react-tooltip'
import { promptsHandlers } from './promptsHandlers'
import { PromptsContext } from '../components/prompts/promptsState'
import { ExpiryContext, type Expiry } from '../components/sidebar/sidebarState'
import { LanguageContext } from '../language'
import { AppChat } from './AppChat'
import { ChatStage } from './ChatStage'
import { AppMenu } from './AppMenu'
import { AppOverlay } from './AppOverlay'
import { useReadyFrame } from './appFrame'
import { bind, ContextStack } from './ContextStack'
import { codingHandlers } from './codingHandlers'
import { LockGate } from '../components/lock/LockGate'
import { CodingContext } from '../components/coding/codingState'
import { TickListsContext, tickListsHandlers } from '../components/lists/tickListsState'

/**
 * The sidebar, the chat and the sheets, once the state has arrived.
 *
 * @returns the screen
 */
export function AppShell() {
  const frame = useReadyFrame()
  const expiry: Expiry = {
    ...frame.sidebar.expiry,
    list: frame.expiring,
    pinnedCount: frame.state.conversations.filter((chat) => chat.fissata).length
  }
  return (
    <ContextStack
      bindings={[
        bind(LanguageContext, frame.language),
        bind(ExpiryContext, expiry),
        bind(CodingContext, codingHandlers(frame)),
        bind(TickListsContext, tickListsHandlers(frame.state.lists ?? [], frame.mergeSnapshot)),
        bind(
          PromptsContext,
          promptsHandlers(frame.state.prompts ?? [], {
            setDraft: frame.setDraft,
            setProcedure: frame.setProcedure,
            setSheet: frame.setSheet,
            setMenu: frame.setMenu,
            mergeSnapshot: frame.mergeSnapshot
          })
        )
      ]}
    >
      <Tooltip.Provider delayDuration={350}>
        <div ref={frame.shell} className="phone-shell flex h-full">
          <div className="menu-presa" aria-hidden="true" />
          <AppMenu />
          <ChatStage>
            <AppChat />
          </ChatStage>
          <AppOverlay />
        </div>
        <LockGate />
      </Tooltip.Provider>
    </ContextStack>
  )
}

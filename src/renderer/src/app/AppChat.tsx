import { projectsOf } from '../../../shared/notebooks'
import { needsWarning } from '../../../shared/retention'
import { ChatPane } from '../components/chat/ChatPane'
import {
  ChatAlertsContext,
  ChatChoicesContext,
  ChatCommandsContext,
  MessageBoxContext,
  OpenChatContext
} from '../components/chat/conversation'
import { PageUpdater } from '../components/phone/PageUpdater'
import { HttpsNotice } from '../components/phone/HttpsNotice'
import { ExpiryNotice } from '../components/sidebar/ExpiryNotice'
import { useReadyFrame } from './appFrame'
import { bind, ContextStack } from './ContextStack'

/**
 * The open chat, and the line that offers a new page while a reply is being written.
 *
 * @returns the chat column
 */
export function AppChat() {
  const frame = useReadyFrame()
  const activeProject = projectsOf(frame.notebooks.quaderni).find(
    (quaderno) => quaderno.id === frame.active?.quadernoId
  )
  return (
    <>
      <ContextStack
        bindings={[
          bind(OpenChatContext, frame.slices.openChat),
          bind(MessageBoxContext, frame.slices.messageBox),
          bind(ChatChoicesContext, frame.slices.choices),
          bind(ChatCommandsContext, frame.slices.commands),
          bind(ChatAlertsContext, frame.slices.alerts)
        ]}
      >
        <ChatPane
          initialSearch={frame.pendingSearch}
          projectName={activeProject?.nome}
          expiryNotice={needsWarning(frame.expiring, frame.seenExpiries) ? <ExpiryNotice /> : undefined}
        />
      </ContextStack>
      <PageUpdater busy={frame.streaming != null} />
      <HttpsNotice />
    </>
  )
}

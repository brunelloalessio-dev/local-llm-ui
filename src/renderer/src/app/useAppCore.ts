import { useEffect, useRef, useState } from 'react'
import type { OllamaStatus, PersistedState } from '../../../shared/types'
import { readSeenExpiries } from '../components/sidebar/seenExpiries'
import { closeSplash } from '../splash'
import type { SentMessage } from './conversationState'
import { useComposer } from './useComposer'
import { useConnection, type ConnectionHandlers } from './useConnection'
import { useOverlays } from './useOverlays'
import { useReplyEvents } from './useReplyEvents'
import { useSwipeMenu } from './useSwipeMenu'
import { useEscapeToStop } from './windowEffects'
import { rememberRemoteModels } from './knownRemoteModels'

/**
 * The state the screen starts from: what is saved, the message being written, and the connection.
 * The chats and the slices are built on top of this by `useAppScreen`.
 *
 * @returns the state and the refs the other hooks share
 */
export function useAppCore() {
  const [state, setState] = useState<PersistedState | null>(null)
  const [status, setStatus] = useState<OllamaStatus | null>(null)
  const overlays = useOverlays(state, setStatus)
  const [seenExpiries, setSeenExpiries] = useState(readSeenExpiries)
  const composer = useComposer()
  const [disconnected, setDisconnected] = useState(false)
  // The hooks below are subscribed once or need each other, so they talk through refs:
  // the message just sent, the one waiting to be sent again, and whether that one has left.
  const lastSent = useRef<SentMessage | null>(null)
  const waitingRef = useRef<SentMessage | null>(null)
  const resent = useRef(false)
  // These three are filled in further down, when what they need exists.
  const handlers = useRef<ConnectionHandlers>({
    reconnected: () => undefined,
    newChat: () => undefined,
    openChat: () => undefined,
    askText: () => undefined
  })
  const compactingRef = useRef(false)
  const reply = useReplyEvents({ setState, composer, setDisconnected, lastSent, waitingRef, resent })
  const pageReady = state !== null
  const swipe = useSwipeMenu(pageReady, overlays.settingsRef)
  const connection = useConnection({
    setState,
    setStatus,
    setSettingsOpen: overlays.setSettingsOpen,
    setDisconnected,
    adoptReply: reply.adoptReply,
    applyEvent: reply.applyEvent,
    frame: reply.frame,
    handlers
  })
  useEscapeToStop(overlays.settingsRef, reply.streamingRef, compactingRef)
  useEffect(() => {
    if (pageReady || disconnected) closeSplash()
  }, [pageReady, disconnected])
  useEffect(() => {
    if (status?.online) rememberRemoteModels(status.remoti ?? [])
  }, [status])
  return {
    state,
    setState,
    status,
    setStatus,
    overlays,
    seenExpiries,
    setSeenExpiries,
    composer,
    disconnected,
    setDisconnected,
    lastSent,
    waitingRef,
    resent,
    handlers,
    compactingRef,
    reply,
    swipe,
    connection
  }
}

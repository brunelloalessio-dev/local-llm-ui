import type { Dispatch, RefObject, SetStateAction } from 'react'
import { stayOn } from '../../../shared/keepActiveChat'
import type { Attachment, PersistedState, ReplyVersion, Rewrite } from '../../../shared/types'
import type { ChosenProcedure } from './useComposer'
import type { ConnectionHandlers } from './useConnection'
import type { SentMessage } from './conversationState'

/** What the reconnection needs from the screen. */
type Screen = {
  waitingRef: RefObject<SentMessage | null>
  resent: RefObject<boolean>
  streamingRef: RefObject<unknown>
  setState: Dispatch<SetStateAction<PersistedState | null>>
  setWaiting: (waiting: boolean) => void
  send: (
    text?: string,
    source?: PersistedState,
    images?: string[],
    attachedDocs?: Attachment[] | null,
    versions?: ReplyVersion[],
    rewrite?: Rewrite,
    chosen?: ChosenProcedure
  ) => Promise<void>
  adoptReply: (snapshot: PersistedState) => void
}

/**
 * After a reconnection: sends the waiting message in its own chat, otherwise just catches up.
 * It fills the ref that `useConnection` calls, which is subscribed once.
 *
 * @param handlers - the ref whose `reconnected` it fills
 * @param screen - the refs and setters it works on
 */
export function useReconnected(handlers: RefObject<ConnectionHandlers>, screen: Screen) {
  handlers.current.reconnected = (snapshot) => {
    const pending = screen.waitingRef.current
    if (pending && !screen.streamingRef.current) {
      screen.waitingRef.current = null
      screen.resent.current = true
      screen.setWaiting(false)
      void screen.send(
        pending.text,
        stayOn(snapshot, pending.conversationId),
        pending.images,
        pending.documenti,
        undefined,
        undefined,
        pending.procedure
      )
      return
    }
    if (screen.resent.current) return
    screen.setState((current) => stayOn(snapshot, current?.activeId))
    screen.adoptReply(snapshot)
  }
}

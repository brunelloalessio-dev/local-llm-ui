import { useEffect, useRef, useState, type Dispatch, type RefObject, type SetStateAction } from 'react'
import type { ChatEvent, OllamaStatus, PersistedState } from '../../../shared/types'
import { findServer, rememberServer } from '../remoteClient'

/**
 * First read of the data, model status every few seconds, and finding the computer again.
 *
 * @param setState Sets the chats and settings shown on screen.
 * @param setStatus Sets the status of the model.
 * @param setSettingsOpen Opens the settings, when the menu of the window asks.
 * @param setDisconnected Says whether the computer is out of reach. Only happens in a browser.
 * @param adoptReply Starts following an answer that is already being written.
 * @param applyEvent Handles an event of an answer.
 * @param frame Pending animation frame of the answer, cancelled on unmount.
 * @param reconnectedRef Brings the screen up to date after a reconnection and sends the waiting message.
 * @param newChatRef Starts a new chat.
 * @param openChatRef Opens a chat by id.
 * @returns `retrying`, true while searching, and `retryServer` to search for the computer again.
 */
export function useConnection({
  setState,
  setStatus,
  setSettingsOpen,
  setDisconnected,
  adoptReply,
  applyEvent,
  frame,
  reconnectedRef,
  newChatRef,
  openChatRef
}: {
  setState: Dispatch<SetStateAction<PersistedState | null>>
  setStatus: Dispatch<SetStateAction<OllamaStatus | null>>
  setSettingsOpen: (open: boolean) => void
  setDisconnected: Dispatch<SetStateAction<boolean>>
  adoptReply: (snapshot: PersistedState) => void
  applyEvent: (event: ChatEvent) => void
  frame: RefObject<number>
  reconnectedRef: RefObject<(snapshot: PersistedState) => void>
  newChatRef: RefObject<() => void>
  openChatRef: RefObject<(id: string) => void>
}) {
  const [retrying, setRetrying] = useState(false)
  const missed = useRef(0)

  useEffect(() => {
    let alive = true
    void window.lume
      .getState()
      .then((snapshot) => {
        if (!alive) return
        missed.current = 0
        setDisconnected(false)
        setState(snapshot)
        adoptReply(snapshot)
      })
      .catch(() => {
        if (alive && window.lume.kind === 'remote') setDisconnected(true)
      })
    /** Asks for the model status, which also tells whether the computer still answers. */
    const pullStatus = () => {
      void window.lume
        .ollamaStatus()
        .then((next) => {
          if (!alive) return
          missed.current = 0
          setStatus(next)
          // Just back after being unreachable: events were missed, so read everything again.
          setDisconnected((wasDisconnected) => {
            if (wasDisconnected) {
              void window.lume
                .getState()
                .then((snapshot) => {
                  if (!alive) return
                  reconnectedRef.current(snapshot)
                })
                .catch(() => {
                  if (alive) setDisconnected(true)
                })
            }
            return false
          })
        })
        .catch(() => {
          if (!alive || window.lume.kind !== 'remote') return
          // One missed answer can be a hiccup: two in a row mean the computer is gone.
          missed.current += 1
          if (missed.current >= 2) setDisconnected(true)
        })
    }
    pullStatus()
    const timer = window.setInterval(pullStatus, 5000)
    const offCommand = window.lume.onCommand((command) => {
      if (command === 'settings') setSettingsOpen(true)
      if (command === 'new-chat') newChatRef.current()
      if (command.startsWith('apri:')) openChatRef.current(command.slice('apri:'.length))
    })
    const offChat = window.lume.onChatEvent((event) => applyEvent(event))
    return () => {
      alive = false
      window.clearInterval(timer)
      offCommand()
      offChat()
      // oxlint-disable-next-line react-hooks/exhaustive-deps -- a frame id, not a node: the latest one is the one to cancel
      if (frame.current) cancelAnimationFrame(frame.current)
    }
    // ! Runs once: applyEvent is safe to keep from the first render because it reads refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /** Looks for the computer on the network and, if found, reconnects to it. */
  async function retryServer() {
    setRetrying(true)
    const url = await findServer()
    if (!url) {
      setRetrying(false)
      setDisconnected(true)
      return
    }
    rememberServer(url)
    try {
      const snapshot = await window.lume.getState()
      missed.current = 0
      setDisconnected(false)
      reconnectedRef.current(snapshot)
      setStatus(await window.lume.ollamaStatus())
    } catch {
      setDisconnected(true)
    } finally {
      setRetrying(false)
    }
  }

  return { retrying, retryServer }
}

import { useEffect, useRef, useState, type Dispatch, type RefObject, type SetStateAction } from 'react'
import type { ChatEvent, OllamaStatus, PersistedState } from '../../../shared/types'
import { findServer, rememberServer } from '../remoteClient'

/**
 * First read of the data, model status every few seconds, and finding the computer again.
 *
 * @param setState Sets the chats and settings shown on screen.
 * @param setStatus Sets the status of the model.
 * @param setSettingsOpen Opens the settings, when the menu of the window asks.
 * @param setScollegato Says whether the computer is out of reach. Only happens in a browser.
 * @param adotta Starts following an answer that is already being written.
 * @param applyEvent Handles an event of an answer.
 * @param frame Pending animation frame of the answer, cancelled on unmount.
 * @param inviaAttesa Brings the screen up to date after a reconnection and sends the waiting message.
 * @param nuovaChatRef Starts a new chat.
 * @param apriRef Opens a chat by id.
 * @returns `riprovo`, true while searching, and `riprovaMac` to search for the computer again.
 */
export function useConnection({
  setState,
  setStatus,
  setSettingsOpen,
  setScollegato,
  adotta,
  applyEvent,
  frame,
  inviaAttesa,
  nuovaChatRef,
  apriRef
}: {
  setState: Dispatch<SetStateAction<PersistedState | null>>
  setStatus: Dispatch<SetStateAction<OllamaStatus | null>>
  setSettingsOpen: (open: boolean) => void
  setScollegato: Dispatch<SetStateAction<boolean>>
  adotta: (snapshot: PersistedState) => void
  applyEvent: (event: ChatEvent) => void
  frame: RefObject<number>
  inviaAttesa: RefObject<(snapshot: PersistedState) => void>
  nuovaChatRef: RefObject<() => void>
  apriRef: RefObject<(id: string) => void>
}) {
  const [riprovo, setRiprovo] = useState(false)
  const mancati = useRef(0)

  useEffect(() => {
    let alive = true
    void window.lume.getState().then((snapshot) => {
      if (!alive) return
      mancati.current = 0
      setScollegato(false)
      setState(snapshot)
      adotta(snapshot)
    }).catch(() => {
      if (alive && window.lume.kind === 'remote') setScollegato(true)
    })
    /** Asks for the model status, which also tells whether the computer still answers. */
    const pullStatus = () => {
      void window.lume.ollamaStatus().then((next) => {
        if (!alive) return
        mancati.current = 0
        setStatus(next)
        // Just back after being unreachable: events were missed, so read everything again.
        setScollegato((era) => {
          if (era) {
            void window.lume.getState().then((snapshot) => {
              if (!alive) return
              inviaAttesa.current(snapshot)
            }).catch(() => {
              if (alive) setScollegato(true)
            })
          }
          return false
        })
      }).catch(() => {
        if (!alive || window.lume.kind !== 'remote') return
        // One missed answer can be a hiccup: two in a row mean the computer is gone.
        mancati.current += 1
        if (mancati.current >= 2) setScollegato(true)
      })
    }
    pullStatus()
    const timer = window.setInterval(pullStatus, 5000)
    const offCommand = window.lume.onCommand((command) => {
      if (command === 'settings') setSettingsOpen(true)
      if (command === 'new-chat') nuovaChatRef.current()
      if (command.startsWith('apri:')) apriRef.current(command.slice('apri:'.length))
    })
    const offChat = window.lume.onChatEvent((event) => applyEvent(event))
    return () => {
      alive = false
      window.clearInterval(timer)
      offCommand()
      offChat()
      if (frame.current) cancelAnimationFrame(frame.current)
    }
    // ! Runs once: applyEvent is safe to keep from the first render because it reads refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /** Looks for the computer on the network and, if found, reconnects to it. */
  async function riprovaMac() {
    setRiprovo(true)
    const url = await findServer()
    if (!url) {
      setRiprovo(false)
      setScollegato(true)
      return
    }
    rememberServer(url)
    try {
      const snapshot = await window.lume.getState()
      mancati.current = 0
      setScollegato(false)
      inviaAttesa.current(snapshot)
      setStatus(await window.lume.ollamaStatus())
    } catch {
      setScollegato(true)
    } finally {
      setRiprovo(false)
    }
  }

  return { riprovo, riprovaMac }
}

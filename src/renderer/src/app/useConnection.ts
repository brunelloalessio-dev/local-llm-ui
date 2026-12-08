import { useEffect, useRef, useState, type Dispatch, type RefObject, type SetStateAction } from 'react'
import type { ChatEvent, OllamaStatus, PersistedState } from '../../../shared/types'
import { cercaServer, ricordaServer } from '../remoteClient'

/** First read of the data, model status every few seconds, and finding the computer again. */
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
    const pullStatus = () => {
      void window.lume.ollamaStatus().then((next) => {
        if (!alive) return
        mancati.current = 0
        setStatus(next)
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
    // applyEvent è stabile rispetto al mount: legge i ref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function riprovaMac() {
    setRiprovo(true)
    const url = await cercaServer()
    if (!url) {
      setRiprovo(false)
      setScollegato(true)
      return
    }
    ricordaServer(url)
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

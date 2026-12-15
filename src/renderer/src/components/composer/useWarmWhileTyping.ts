import { useEffect } from 'react'
import { inMemory, worthWarming } from '../../../../shared/modelWarm'
import { forgetWarming, startWarming } from '../../app/modelWarming'
import { useMessageBox, useOpenChat } from '../chat/conversation'

/**
 * Starts loading the model of the open chat as soon as something is written in the message box,
 * so the answer does not wait for it after sending. Nothing happens while an answer runs, with an
 * empty box, or when the model is already in memory or cannot be loaded here.
 */
export function useWarmWhileTyping(): void {
  const { draft } = useMessageBox()
  const { conversation, status, busy } = useOpenChat()
  const model = conversation?.model ?? ''
  const writing = draft.trim() !== ''
  const worth = worthWarming(status, model)
  const loaded = Boolean(status?.online && model && inMemory(status, model))
  useEffect(() => {
    // Once in memory, a later unload (Ollama lets models go after a while) may load it again.
    if (loaded) forgetWarming(model)
    if (!worth || busy || !writing) return
    startWarming(model, (name) => window.lume.scaldaModello(name))
  }, [worth, loaded, busy, writing, model])
}

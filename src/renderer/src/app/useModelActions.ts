import { useState, type Dispatch, type SetStateAction } from 'react'
import { saysUnreachable } from '../../../shared/connectionWords'
import type { Conversation, OllamaStatus, PersistedState } from '../../../shared/types'

/**
 * The two slow actions of the open chat: freeing the model and writing a summary of the chat.
 *
 * @param state Chats and settings on screen, null while loading.
 * @param active The open chat, if any.
 * @param streaming Answer in progress, if any.
 * @param setStatus Sets the status of the model.
 * @param setActivity Sets the line that says what the model is doing.
 * @param setDisconnected Says that the computer is out of reach.
 * @param mergeSnapshot Takes a new state from the computer.
 * @returns Each action with whether it is running, and the error of the summary.
 */
export function useModelActions({
  state,
  active,
  streaming,
  setStatus,
  setActivity,
  setDisconnected,
  mergeSnapshot
}: {
  state: PersistedState | null
  active: Conversation | null
  streaming: { conversationId: string; messageId: string } | null
  setStatus: Dispatch<SetStateAction<OllamaStatus | null>>
  setActivity: (value: string) => void
  setDisconnected: (value: boolean) => void
  mergeSnapshot: (snapshot: PersistedState, apri?: string | null) => void
}) {
  const [unloading, setUnloading] = useState(false)
  const [compacting, setCompacting] = useState(false)
  const [compactError, setCompactError] = useState('')

  /** Frees the memory taken by the model. An error ends up in the model status. */
  async function unload() {
    if (!state || streaming || unloading) return
    const model = active?.model || state.settings.defaultModel
    if (!model) return
    setUnloading(true)
    try {
      setStatus(await window.lume.unloadModel(model))
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      setStatus((current) =>
        current ? { ...current, error: message } : { online: false, models: [], loaded: [], error: message }
      )
    } finally {
      setUnloading(false)
    }
  }

  /** Summarises the open chat, so the model has less to read. */
  async function compact() {
    if (!active || streaming || compacting) return
    setCompactError('')
    setCompacting(true)
    setActivity('Riassumo la chat…')
    try {
      const result = await window.lume.compattaChat(active.id)
      mergeSnapshot(result.state)
      if (!result.ok) setCompactError(result.errore || 'Non riesco a riassumere.')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Non riesco a riassumere.'
      if (window.lume.kind === 'remote' && saysUnreachable(message)) setDisconnected(true)
      else setCompactError(message)
    } finally {
      setCompacting(false)
      setActivity('')
    }
  }

  /**
   * «Continue from here»: summarises the chat up to a message and opens a new chat that starts from
   * that summary. It is shown like the compaction: a status line while the model writes.
   *
   * @param messageId the last message that goes into the summary
   */
  async function continueFrom(messageId: string) {
    if (!active || streaming || compacting) return
    setCompactError('')
    setCompacting(true)
    setActivity('Riassumo la chat…')
    try {
      const result = await window.lume.continuaDaQui(active.id, messageId)
      // ! The new chat is opened by name: without it the screen stays on the original.
      mergeSnapshot(result.state, result.ok ? result.state.activeId : undefined)
      if (!result.ok) setCompactError(result.errore || 'Non riesco a riassumere.')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Non riesco a riassumere.'
      if (window.lume.kind === 'remote' && saysUnreachable(message)) setDisconnected(true)
      else setCompactError(message)
    } finally {
      setCompacting(false)
      setActivity('')
    }
  }

  return { unloading, unload, compacting, compactError, compact, continueFrom }
}

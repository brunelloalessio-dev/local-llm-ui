import { useState, type Dispatch, type SetStateAction } from 'react'
import type { FirstTry } from '../../../shared/firstTries'
import { baseNotebook } from '../../../shared/notebooks'
import type { Conversation, Attachment, OllamaStatus, PersistedState } from '../../../shared/types'
import type { ProjectData } from '../components/sidebar/ProjectSheet'
import { newId } from '../newId'
import { saysUnreachable } from '../../../shared/connectionWords'

/**
 * What can be done to chats and projects from the sidebar, the chat and the sheets.
 *
 * @param state Chats and settings on screen, null while loading.
 * @param active The open chat, if any.
 * @param streaming Answer in progress, if any.
 * @param setStatus Sets the status of the model.
 * @param setActivity Sets the line that says what the model is doing.
 * @param setDisconnected Says that the computer is out of reach.
 * @param setMenu Opens or closes the phone menu.
 * @param setSheet Closes the sheet over the chat.
 * @param setProjectId Opens or closes the sheet of a project.
 * @param setPendingSearch Sets the words to search for when a chat opens.
 * @param setHint Sets the hint shown to the user.
 * @param setDraft Sets the text in the message box.
 * @param setPhoto Sets the attached photo.
 * @param setDocuments Sets the attached documents.
 * @param openSettings Opens the settings.
 * @param mergeSnapshot Takes a new state from the computer.
 * @returns The actions, with the state of the slow ones and of the last deletion.
 */
export function useChatActions({
  state,
  active,
  streaming,
  setStatus,
  setActivity,
  setDisconnected,
  setMenu,
  setSheet,
  setProjectId,
  setPendingSearch,
  setHint,
  setDraft,
  setPhoto,
  setDocuments,
  openSettings,
  mergeSnapshot
}: {
  state: PersistedState | null
  active: Conversation | null
  streaming: { conversationId: string; messageId: string } | null
  setStatus: Dispatch<SetStateAction<OllamaStatus | null>>
  setActivity: (value: string) => void
  setDisconnected: (value: boolean) => void
  setMenu: (open: boolean) => void
  setSheet: (sheet: null) => void
  setProjectId: (id: string | null) => void
  setPendingSearch: (value: string) => void
  setHint: (value: string) => void
  setDraft: (value: string) => void
  setPhoto: (value: string | null) => void
  setDocuments: (value: Attachment[]) => void
  openSettings: () => void
  mergeSnapshot: (snapshot: PersistedState, apri?: string | null) => void
}) {
  const [unloading, setUnloading] = useState(false)
  const [compacting, setCompacting] = useState(false)
  const [compactError, setCompactError] = useState('')
  /** The last deleted chat, while it can still be undone. `aperta`: it was the one on screen. */
  const [deleted, setDeleted] = useState<{ id: string; aperta: boolean } | null>(null)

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
   * Starts a new chat. Without a project it goes outside the folders.
   * A chat that is still empty is moved instead: no second one is created.
   *
   * @param projectId Project for the chat.
   */
  async function newChat(projectId?: string) {
    if (!state) return
    const target = projectId ?? baseNotebook(state.settings.quaderni).id
    const current = state.conversations.find((item) => item.id === state.activeId) ?? null
    if (!current && !projectId) return
    setPendingSearch('')
    setHint('')
    setMenu(false)
    if (current && current.messages.length === 0) {
      if (current.quadernoId !== target)
        await mutate(() => window.lume.patchConversation(current.id, { quadernoId: target }))
      return
    }
    await mutate(() => window.lume.createConversation(target), true)
  }

  /**
   * Creates or changes a project.
   *
   * @param id Project to change, empty string for a new one.
   * @param data What was written in the project sheet.
   */
  async function saveProject(id: string, data: ProjectData) {
    if (!state) return
    const notebooks = state.settings.quaderni
    const next = id
      ? notebooks.map((notebook) => (notebook.id === id ? { ...notebook, ...data } : notebook))
      : [...notebooks, { id: newId(), ...data }]
    setProjectId(null)
    mergeSnapshot(await window.lume.saveSettings({ quaderni: next }))
  }

  /**
   * Deletes a project.
   *
   * @param id Project to delete.
   */
  async function deleteProject(id: string) {
    if (!state) return
    setProjectId(null)
    mergeSnapshot(
      await window.lume.saveSettings({ quaderni: state.settings.quaderni.filter((notebook) => notebook.id !== id) })
    )
  }

  /**
   * A first try starts in an empty chat with the request already written: the user sends it.
   * One without a request opens the settings.
   *
   * @param firstTry The thing to try.
   */
  async function startTry(firstTry: FirstTry) {
    setSheet(null)
    setMenu(false)
    if (!firstTry.richiesta) {
      openSettings()
      return
    }
    let id = active && active.messages.length === 0 ? active.id : null
    if (!id) {
      const created = await window.lume.createConversation(state ? baseNotebook(state.settings.quaderni).id : undefined)
      mergeSnapshot(created, created.activeId)
      id = created.activeId
    }
    if (!id) return
    await mutate(() => window.lume.patchConversation(id, { mode: 'chat', webSearch: Boolean(firstTry.web) }))
    setDraft(firstTry.richiesta)
    setPhoto(null)
    setDocuments([])
    setHint(firstTry.aiuto || 'La richiesta è già scritta: premi invio.')
  }

  /**
   * Keeps or discards what the last answer proposed to remember.
   *
   * @param keep True to keep it.
   */
  async function decideMemory(keep: boolean) {
    if (!active || streaming) return
    const message = [...active.messages]
      .reverse()
      .find((item) => item.role === 'assistant' && item.memoria?.stato === 'proposta')
    if (!message) return
    mergeSnapshot(await window.lume.decidiMemoria(active.id, message.id, keep))
  }

  /**
   * Answers the card of an automation the last answer proposed.
   *
   * @param messageId The answer carrying the card.
   * @param choice Create it, drop it, or open it in the automations to change it.
   * @returns What went wrong, empty if it went well.
   */
  async function decideAutomation(messageId: string, choice: 'crea' | 'no' | 'cambia'): Promise<string> {
    if (!active) return ''
    try {
      const result = await window.lume.decidiAutomazione(active.id, messageId, choice)
      mergeSnapshot(result.state)
      return result.ok ? '' : result.errore || ''
    } catch (error) {
      return error instanceof Error ? error.message : String(error)
    }
  }

  /**
   * Runs an operation that returns the new state, and shows it.
   *
   * @param run The operation.
   * @param follow Open the chat the operation chose, instead of staying where we are.
   * @example await mutate(() => window.lume.setActive(id), true)
   */
  async function mutate(run: () => Promise<PersistedState>, follow = false) {
    const snapshot = await run()
    mergeSnapshot(snapshot, follow ? snapshot.activeId : undefined)
  }

  /**
   * Deletes a chat and remembers it, so it can be undone.
   *
   * @param id Chat to delete.
   */
  async function deleteChat(id: string) {
    const wasOpen = state?.activeId === id
    await mutate(() => window.lume.deleteConversation(id))
    setDeleted({ id, aperta: wasOpen })
  }

  /** Brings back the last deleted chat, opening it again if it was on screen. */
  async function undoDelete() {
    if (!deleted) return
    const { id, aperta: wasOpen } = deleted
    setDeleted(null)
    await mutate(() => window.lume.ripristinaConversazione(id))
    if (wasOpen) await mutate(() => window.lume.setActive(id), true)
  }

  return {
    unloading,
    unload,
    compacting,
    compactError,
    compact,
    deleted,
    setDeleted,
    deleteChat,
    undoDelete,
    newChat,
    saveProject,
    deleteProject,
    startTry,
    decideMemory,
    decideAutomation,
    mutate
  }
}

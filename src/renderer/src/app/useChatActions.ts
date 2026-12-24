import { DIARY_PROJECT } from '../../../shared/diary'
import { useState } from 'react'
import { flushSync } from 'react-dom'
import type { PdfEdit } from '../../../shared/pdfCard'
import type { Composer } from './useComposer'
import type { FirstTry } from '../../../shared/firstTries'
import { baseNotebook, projectModel } from '../../../shared/notebooks'
import type { RevisionDecision } from '../../../shared/revision'
import type { Conversation, PersistedState } from '../../../shared/types'
import type { ProjectData } from '../components/sidebar/ProjectSheet'
import { newId } from '../newId'
import type { EventPicks } from '../../../shared/calendarChoice'

/**
 * What can be done to chats and projects from the sidebar, the chat and the sheets.
 *
 * @param state Chats and settings on screen, null while loading.
 * @param active The open chat, if any.
 * @param streaming Answer in progress, if any.
 * @param setMenu Opens or closes the phone menu.
 * @param overlays `setSheet` closes the sheet over the chat, `setProjectId` opens or closes the sheet of a project.
 * @param composer The message box and what goes with it.
 * @param openSettings Opens the settings.
 * @param mergeSnapshot Takes a new state from the computer.
 * @returns The actions, with the last deletion while it can be undone.
 */
export function useChatActions({
  state,
  active,
  streaming,
  setMenu,
  overlays,
  composer,
  openSettings,
  mergeSnapshot
}: {
  state: PersistedState | null
  active: Conversation | null
  streaming: { conversationId: string; messageId: string } | null
  setMenu: (open: boolean) => void
  overlays: { setSheet: (sheet: null) => void; setProjectId: (id: string | null) => void }
  composer: Composer
  openSettings: () => void
  mergeSnapshot: (snapshot: PersistedState, apri?: string | null) => void
}) {
  /** The last deleted chat, while it can still be undone. `aperta`: it was the one on screen. */
  const [deleted, setDeleted] = useState<{ id: string; aperta: boolean } | null>(null)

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
    composer.setPendingSearch('')
    composer.setHint('')
    setMenu(false)
    if (current && current.messages.length === 0) {
      if (current.quadernoId !== target)
        // An empty chat takes the model of the project it moves to, as a new one there would.
        await mutate(() =>
          window.lume.patchConversation(current.id, { quadernoId: target, model: projectModel(state.settings, target) })
        )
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
    overlays.setProjectId(null)
    mergeSnapshot(await window.lume.saveSettings({ quaderni: next }))
  }

  /**
   * Deletes a project.
   *
   * @param id Project to delete.
   */
  async function deleteProject(id: string) {
    if (!state) return
    overlays.setProjectId(null)
    mergeSnapshot(
      await window.lume.saveSettings({ quaderni: state.settings.quaderni.filter((notebook) => notebook.id !== id) })
    )
    // The confirmation said that its documents go too, and only here: no other device takes away the pages of the diary.
    if (id === DIARY_PROJECT) await window.lume.diary?.forget()
  }

  /**
   * A first try starts in an empty chat with the request already written: the user sends it.
   * One without a request opens the settings.
   *
   * @param firstTry The thing to try.
   */
  async function startTry(firstTry: FirstTry) {
    overlays.setSheet(null)
    setMenu(false)
    if (!firstTry.richiesta) {
      openSettings()
      return
    }
    const id = await emptyChatId()
    if (!id) return
    await mutate(() => window.lume.patchConversation(id, { mode: 'chat', webSearch: Boolean(firstTry.web) }))
    composer.fill(firstTry.richiesta, [], [])
    composer.setHint(firstTry.aiuto || 'La richiesta è già scritta: premi invio.')
  }

  /** @returns the open chat if it is empty, otherwise a new one in the base project; null if none could be made */
  async function emptyChatId(): Promise<string | null> {
    if (active && active.messages.length === 0) return active.id
    const created = await window.lume.createConversation(state ? baseNotebook(state.settings.quaderni).id : undefined)
    // ! The new chat must be on screen before the text is written in: `useChatDrafts` clears the text
    // ! left by the chat just closed, and a text written first would be taken for it.
    flushSync(() => mergeSnapshot(created, created.activeId))
    return created.activeId
  }

  /**
   * A question that came from outside (the address `fioca://chiedi`): written in an empty chat, never sent.
   * What was already written stays, the question goes under it.
   * ! The person presses enter: a link must not start the model on its own.
   *
   * @param text The question.
   */
  async function askFromOutside(text: string) {
    overlays.setSheet(null)
    setMenu(false)
    if (!(await emptyChatId())) return
    composer.append(text)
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
   * Answers the card of a Calendar event the last answer proposed.
   *
   * @param messageId The answer carrying the card.
   * @param choice Add it to the Calendar, or drop it.
   * @param repeat What the card's menu says, `none` for once.
   * @param alert Minutes before the start from the card's menu, `none` for no alert; undefined for a reminder.
   * @returns What went wrong, empty if it went well.
   */
  async function decideEvent(messageId: string, choice: 'aggiungi' | 'no', picked: EventPicks): Promise<string> {
    if (!active) return ''
    try {
      const { repeat, alert, calendarId, events, kind } = picked
      const result = await window.lume.decidiEvento(
        active.id,
        messageId,
        choice,
        repeat,
        alert,
        calendarId,
        events,
        kind
      )
      mergeSnapshot(result.state)
      return result.ok ? '' : result.errore || ''
    } catch (error) {
      return error instanceof Error ? error.message : String(error)
    }
  }

  /**
   * Answers the card of a script the last answer proposed: runs it (the answer comes when it ends) or drops it.
   *
   * @param messageId The answer carrying the card.
   * @param choice Run it, or drop it.
   * @returns What went wrong, empty if it went well.
   */
  async function decideCode(messageId: string, choice: 'esegui' | 'no'): Promise<string> {
    if (!active || !window.lume.runCode) return ''
    try {
      const result = await window.lume.runCode(active.id, messageId, choice)
      mergeSnapshot(result.state)
      return result.ok ? '' : result.errore || ''
    } catch (error) {
      return error instanceof Error ? error.message : String(error)
    }
  }

  /**
   * Answers the card of changes to files the last answer proposed: writes them, puts the old text back, or drops them.
   *
   * @param messageId The answer carrying the card.
   * @param choice Apply, undo what was applied, or drop.
   * @returns What went wrong, empty if it went well.
   */
  async function decidePatch(messageId: string, choice: 'applica' | 'annulla' | 'no'): Promise<string> {
    if (!active || !window.lume.decidePatch) return ''
    try {
      const result = await window.lume.decidePatch(active.id, messageId, choice)
      mergeSnapshot(result.state)
      return result.ok ? '' : result.errore || ''
    } catch (error) {
      return error instanceof Error ? error.message : String(error)
    }
  }

  /**
   * Answers the PDF card of an answer: saves a new file where the person says, or drops it.
   *
   * @param messageId The answer carrying the card.
   * @param choice Save or drop.
   * @param edit The pages and values as they are on the card.
   * @returns What went wrong, empty if it went well or the dialog was closed.
   */
  async function decidePdf(messageId: string, choice: 'salva' | 'no', edit?: PdfEdit): Promise<string> {
    if (!active || !window.lume.decidePdf) return ''
    try {
      const result = await window.lume.decidePdf(active.id, messageId, choice, edit)
      mergeSnapshot(result.state)
      return result.ok || result.canceled ? '' : result.errore || ''
    } catch (error) {
      return error instanceof Error ? error.message : String(error)
    }
  }

  /**
   * Records what was decided about a change of a revised text.
   *
   * @param messageId The answer carrying the revision.
   * @param index The change, or -1 for all of them.
   * @param decision Accepted, rejected, or back to pending.
   * @returns What went wrong, empty if it went well.
   */
  async function decideRevision(messageId: string, index: number, decision: RevisionDecision): Promise<string> {
    if (!active) return ''
    try {
      const result = await window.lume.decidiRevisione(active.id, messageId, index, decision)
      mergeSnapshot(result.state)
      return result.ok ? '' : result.errore || ''
    } catch (error) {
      return error instanceof Error ? error.message : String(error)
    }
  }

  /**
   * Answers a plan that waits for a yes.
   *
   * @param messageId The answer carrying it.
   * @param choice Start it, or drop it.
   * @returns Whether the computer took the choice.
   */
  async function decidePlan(messageId: string, choice: 'vai' | 'no'): Promise<boolean> {
    if (!active) return false
    const result = await window.lume.decidiPiano(active.id, messageId, choice)
    mergeSnapshot(result.state)
    return result.ok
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
    deleted,
    setDeleted,
    deleteChat,
    undoDelete,
    newChat,
    saveProject,
    deleteProject,
    startTry,
    askFromOutside,
    decideMemory,
    decideAutomation,
    decideEvent,
    decideCode,
    decidePatch,
    decidePdf,
    decideRevision,
    decidePlan,
    mutate
  }
}

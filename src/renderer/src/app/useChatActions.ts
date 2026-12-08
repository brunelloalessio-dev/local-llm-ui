import { useState, type Dispatch, type SetStateAction } from 'react'
import type { FirstTry } from '../../../shared/firstTries'
import { baseNotebook } from '../../../shared/notebooks'
import type { Conversation, Attachment, OllamaStatus, PersistedState } from '../../../shared/types'
import type { DatiProgetto } from '../components/sidebar/ProgettoFoglio'
import { nuovoId } from '../nuovoId'

/**
 * What can be done to chats and projects from the sidebar, the chat and the sheets.
 *
 * @param state Chats and settings on screen, null while loading.
 * @param active The open chat, if any.
 * @param streaming Answer in progress, if any.
 * @param setStatus Sets the status of the model.
 * @param setActivity Sets the line that says what the model is doing.
 * @param setScollegato Says that the computer is out of reach.
 * @param setMenu Opens or closes the phone menu.
 * @param setFoglio Closes the sheet over the chat.
 * @param setProgetto Opens or closes the sheet of a project.
 * @param setCercaPronta Sets the words to search for when a chat opens.
 * @param setSuggerimento Sets the hint shown to the user.
 * @param setDraft Sets the text in the message box.
 * @param setFoto Sets the attached photo.
 * @param setDocumenti Sets the attached documents.
 * @param apriImpostazioni Opens the settings.
 * @param mergeSnapshot Takes a new state from the computer.
 * @returns The actions, with the state of the slow ones and of the last deletion.
 */
export function useChatActions({
  state,
  active,
  streaming,
  setStatus,
  setActivity,
  setScollegato,
  setMenu,
  setFoglio,
  setProgetto,
  setCercaPronta,
  setSuggerimento,
  setDraft,
  setFoto,
  setDocumenti,
  apriImpostazioni,
  mergeSnapshot
}: {
  state: PersistedState | null
  active: Conversation | null
  streaming: { conversationId: string; messageId: string } | null
  setStatus: Dispatch<SetStateAction<OllamaStatus | null>>
  setActivity: (value: string) => void
  setScollegato: (value: boolean) => void
  setMenu: (open: boolean) => void
  setFoglio: (sheet: null) => void
  setProgetto: (id: string | null) => void
  setCercaPronta: (value: string) => void
  setSuggerimento: (value: string) => void
  setDraft: (value: string) => void
  setFoto: (value: string | null) => void
  setDocumenti: (value: Attachment[]) => void
  apriImpostazioni: () => void
  mergeSnapshot: (snapshot: PersistedState, apri?: string | null) => void
}) {
  const [unloading, setUnloading] = useState(false)
  const [compattando, setCompattando] = useState(false)
  const [compattaErrore, setCompattaErrore] = useState('')
  /** The last deleted chat, while it can still be undone. `aperta`: it was the one on screen. */
  const [eliminata, setEliminata] = useState<{ id: string; aperta: boolean } | null>(null)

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
  async function compatta() {
    if (!active || streaming || compattando) return
    setCompattaErrore('')
    setCompattando(true)
    setActivity('Riassumo la chat…')
    try {
      const result = await window.lume.compattaChat(active.id)
      mergeSnapshot(result.state)
      if (!result.ok) setCompattaErrore(result.errore || 'Non riesco a riassumere.')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Non riesco a riassumere.'
      // ! Matched against the Italian error messages: change them together.
      if (window.lume.kind === 'remote' && /Non raggiungo|si è interrotta/.test(message)) setScollegato(true)
      else setCompattaErrore(message)
    } finally {
      setCompattando(false)
      setActivity('')
    }
  }

  /**
   * Starts a new chat. Without a project it goes outside the folders.
   * A chat that is still empty is moved instead: no second one is created.
   *
   * @param progettoId Project for the chat.
   */
  async function nuovaChat(progettoId?: string) {
    if (!state) return
    const dove = progettoId ?? baseNotebook(state.settings.quaderni).id
    const corrente = state.conversations.find((item) => item.id === state.activeId) ?? null
    if (!corrente && !progettoId) return
    setCercaPronta('')
    setSuggerimento('')
    setMenu(false)
    if (corrente && corrente.messages.length === 0) {
      if (corrente.quadernoId !== dove) await mutate(() => window.lume.patchConversation(corrente.id, { quadernoId: dove }))
      return
    }
    await mutate(() => window.lume.createConversation(dove), true)
  }

  /**
   * Creates or changes a project.
   *
   * @param id Project to change, empty string for a new one.
   * @param dati What was written in the project sheet.
   */
  async function salvaProgetto(id: string, dati: DatiProgetto) {
    if (!state) return
    const quaderni = state.settings.quaderni
    const prossimi = id
      ? quaderni.map((quaderno) => (quaderno.id === id ? { ...quaderno, ...dati } : quaderno))
      : [...quaderni, { id: nuovoId(), ...dati }]
    setProgetto(null)
    mergeSnapshot(await window.lume.saveSettings({ quaderni: prossimi }))
  }

  /**
   * Deletes a project.
   *
   * @param id Project to delete.
   */
  async function eliminaProgetto(id: string) {
    if (!state) return
    setProgetto(null)
    mergeSnapshot(await window.lume.saveSettings({ quaderni: state.settings.quaderni.filter((quaderno) => quaderno.id !== id) }))
  }

  /**
   * A first try starts in an empty chat with the request already written: the user sends it.
   * One without a request opens the settings.
   *
   * @param prova The thing to try.
   */
  async function faiProva(prova: FirstTry) {
    setFoglio(null)
    setMenu(false)
    if (!prova.richiesta) {
      apriImpostazioni()
      return
    }
    let id = active && active.messages.length === 0 ? active.id : null
    if (!id) {
      const creata = await window.lume.createConversation(state ? baseNotebook(state.settings.quaderni).id : undefined)
      mergeSnapshot(creata, creata.activeId)
      id = creata.activeId
    }
    if (!id) return
    await mutate(() => window.lume.patchConversation(id, { mode: 'chat', webSearch: Boolean(prova.web) }))
    setDraft(prova.richiesta)
    setFoto(null)
    setDocumenti([])
    setSuggerimento(prova.aiuto || 'La richiesta è già scritta: premi invio.')
  }

  /**
   * Keeps or discards what the last answer proposed to remember.
   *
   * @param tieni True to keep it.
   */
  async function memoria(tieni: boolean) {
    if (!active || streaming) return
    const message = [...active.messages].reverse().find((item) => item.role === 'assistant' && item.memoria?.stato === 'proposta')
    if (!message) return
    mergeSnapshot(await window.lume.decidiMemoria(active.id, message.id, tieni))
  }

  /**
   * Runs an operation that returns the new state, and shows it.
   *
   * @param run The operation.
   * @param segui Open the chat the operation chose, instead of staying where we are.
   * @example await mutate(() => window.lume.setActive(id), true)
   */
  async function mutate(run: () => Promise<PersistedState>, segui = false) {
    const snapshot = await run()
    mergeSnapshot(snapshot, segui ? snapshot.activeId : undefined)
  }

  /**
   * Deletes a chat and remembers it, so it can be undone.
   *
   * @param id Chat to delete.
   */
  async function elimina(id: string) {
    const aperta = state?.activeId === id
    await mutate(() => window.lume.deleteConversation(id))
    setEliminata({ id, aperta })
  }

  /** Brings back the last deleted chat, opening it again if it was on screen. */
  async function annullaElimina() {
    if (!eliminata) return
    const { id, aperta } = eliminata
    setEliminata(null)
    await mutate(() => window.lume.ripristinaConversazione(id))
    if (aperta) await mutate(() => window.lume.setActive(id), true)
  }

  return {
    unloading,
    unload,
    compattando,
    compattaErrore,
    compatta,
    eliminata,
    setEliminata,
    elimina,
    annullaElimina,
    nuovaChat,
    salvaProgetto,
    eliminaProgetto,
    faiProva,
    memoria,
    mutate
  }
}

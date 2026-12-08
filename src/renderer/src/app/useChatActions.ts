import { useState, type Dispatch, type SetStateAction } from 'react'
import type { Prova } from '../../../shared/prove'
import { quadernoBase } from '../../../shared/quaderni'
import type { Conversation, Documento, OllamaStatus, PersistedState } from '../../../shared/types'
import type { DatiProgetto } from '../components/sidebar/ProgettoFoglio'
import { nuovoId } from '../nuovoId'

/** What can be done to chats and projects from the sidebar, the chat and the sheets. */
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
  setDocumenti: (value: Documento[]) => void
  apriImpostazioni: () => void
  mergeSnapshot: (snapshot: PersistedState, apri?: string | null) => void
}) {
  const [unloading, setUnloading] = useState(false)
  const [compattando, setCompattando] = useState(false)
  const [compattaErrore, setCompattaErrore] = useState('')
  /** L'ultima chat eliminata, finché si può ancora annullare. */
  const [eliminata, setEliminata] = useState<{ id: string; aperta: boolean } | null>(null)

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
      if (window.lume.kind === 'remote' && /Non raggiungo|si è interrotta/.test(message)) setScollegato(true)
      else setCompattaErrore(message)
    } finally {
      setCompattando(false)
      setActivity('')
    }
  }

  /** Senza progetto la chat va fuori dalle cartelle. Una chat ancora vuota si sposta: non se ne crea un'altra. */
  async function nuovaChat(progettoId?: string) {
    if (!state) return
    const dove = progettoId ?? quadernoBase(state.settings.quaderni).id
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

  async function salvaProgetto(id: string, dati: DatiProgetto) {
    if (!state) return
    const quaderni = state.settings.quaderni
    const prossimi = id
      ? quaderni.map((quaderno) => (quaderno.id === id ? { ...quaderno, ...dati } : quaderno))
      : [...quaderni, { id: nuovoId(), ...dati }]
    setProgetto(null)
    mergeSnapshot(await window.lume.saveSettings({ quaderni: prossimi }))
  }

  async function eliminaProgetto(id: string) {
    if (!state) return
    setProgetto(null)
    mergeSnapshot(await window.lume.saveSettings({ quaderni: state.settings.quaderni.filter((quaderno) => quaderno.id !== id) }))
  }

  /** Una prova parte in una chat vuota, con la richiesta già scritta: la manda chi prova. */
  async function faiProva(prova: Prova) {
    setFoglio(null)
    setMenu(false)
    if (!prova.richiesta) {
      apriImpostazioni()
      return
    }
    let id = active && active.messages.length === 0 ? active.id : null
    if (!id) {
      const creata = await window.lume.createConversation(state ? quadernoBase(state.settings.quaderni).id : undefined)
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

  async function memoria(tieni: boolean) {
    if (!active || streaming) return
    const message = [...active.messages].reverse().find((item) => item.role === 'assistant' && item.memoria?.stato === 'proposta')
    if (!message) return
    mergeSnapshot(await window.lume.decidiMemoria(active.id, message.id, tieni))
  }

  /** Con `segui` si apre la chat che l'operazione ha scelto. */
  async function mutate(run: () => Promise<PersistedState>, segui = false) {
    const snapshot = await run()
    mergeSnapshot(snapshot, segui ? snapshot.activeId : undefined)
  }

  async function elimina(id: string) {
    const aperta = state?.activeId === id
    await mutate(() => window.lume.deleteConversation(id))
    setEliminata({ id, aperta })
  }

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

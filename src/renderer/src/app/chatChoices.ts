import type { Conversation, Mode, PersistedState } from '../../../shared/types'
import type { ChatChoices } from '../components/chat/conversation'

/**
 * The chat shown before the first message: it does not exist yet, so it holds the choices made so far.
 *
 * @param mode chosen mode
 * @param model default model
 * @param webSearch whether web search is on
 * @returns an empty chat with no id
 */
export function unsavedChat(mode: Mode, model: string, webSearch: boolean): Conversation {
  return {
    id: '',
    title: 'Nuova chat',
    mode,
    model,
    webSearch,
    createdAt: 0,
    updatedAt: 0,
    messages: [],
    transcript: []
  }
}

/**
 * How mode, model, web search and reasoning are changed: on the open chat, or for the one not written yet.
 *
 * @param app.active the open chat, or null before the first message
 * @param app.idleSearch web search chosen before the chat exists; setIdleSearch and setIdleMode keep the choices
 * @param app.mutate runs an operation on the computer and shows the result
 * @param app.mergeSnapshot shows the state the computer sends back
 * @returns the four handlers of the chat choices
 */
export function choiceHandlers({
  active,
  idleSearch,
  setIdleMode,
  setIdleSearch,
  mutate,
  mergeSnapshot
}: {
  active: Conversation | null
  idleSearch: boolean
  setIdleMode: (mode: Mode) => void
  setIdleSearch: (value: boolean) => void
  mutate: (operation: () => Promise<PersistedState>) => unknown
  mergeSnapshot: (snapshot: PersistedState) => void
}): Pick<ChatChoices, 'onMode' | 'onModel' | 'onWebSearch' | 'onThink' | 'onPlanFirst' | 'onCodingPlan'> {
  return {
    onMode: (mode) => {
      // Every mode but plain chat searches the web.
      const webSearch = mode === 'chat' ? (active?.webSearch ?? idleSearch) : true
      if (!active) {
        setIdleMode(mode)
        setIdleSearch(webSearch)
        return
      }
      void mutate(() => window.lume.patchConversation(active.id, { mode, webSearch }))
    },
    onModel: (model) => {
      if (!active) {
        void window.lume.saveSettings({ defaultModel: model }).then(mergeSnapshot)
        return
      }
      void mutate(() => window.lume.patchConversation(active.id, { model }))
    },
    onWebSearch: (webSearch) => {
      if (!active) {
        setIdleSearch(webSearch)
        return
      }
      void mutate(() => window.lume.patchConversation(active.id, { webSearch }))
    },
    onThink: (think) => {
      void window.lume.saveSettings({ think }).then(mergeSnapshot)
    },
    onPlanFirst: (planFirst) => {
      void window.lume.saveSettings({ planFirst }).then(mergeSnapshot)
    },
    onCodingPlan: async (codingPlan) => {
      if (active) mergeSnapshot(await window.lume.patchConversation(active.id, { codingPlan }))
    }
  }
}

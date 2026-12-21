import { linguaDa } from '../../../shared/lingue/index'
import { normalizeNotebooks } from '../../../shared/notebooks'
import { expiringChats } from '../../../shared/retention'
import type { Attachment, PersistedState, Settings } from '../../../shared/types'
import type { ChosenProcedure } from './useComposer'
import { useFirstTries } from '../components/onboarding/FirstTries'
import { useScreenSlices } from './chatSlices'
import { useSidebarHandlers } from './sidebarSlices'
import { useSideReply } from './useSideReply'
import type { useAppCore } from './useAppCore'
import type { useChatSession } from './useChatSession'
import { useDocumentLanguage } from './windowEffects'

/** What `useAppCore` returns. */
type Core = ReturnType<typeof useAppCore>
/** What `useChatSession` returns. */
type Session = ReturnType<typeof useChatSession>
/** The first tries and the two settings actions. */
type Extras = {
  tries: ReturnType<typeof useFirstTries>
  openSettings: () => void
  applySettings: (patch: Partial<Settings>) => void
}

/**
 * The slices of the screen, once the chats and the settings are known.
 * Until then it still calls the hooks, and says the screen is not ready.
 *
 * @param core - the shared state
 * @param session - the actions of the open chat
 * @param extras - the tries and the settings actions
 * @returns the language, and the slices when the state has arrived
 */
export function useBoundScreen(core: Core, session: Session, extras: Extras) {
  // The language chosen in the settings, once they are known; until then that of this device.
  const language = linguaDa(core.state?.settings.lingua, navigator.language)
  useDocumentLanguage(language, core.state !== null)
  const notebooks = core.state
    ? normalizeNotebooks({
        nota: core.state.settings.nota,
        quaderni: core.state.settings.quaderni,
        quadernoId: core.state.settings.quadernoId
      })
    : null
  const settings = core.state && notebooks ? { ...core.state.settings, ...notebooks } : null
  const model = session.active?.model || settings?.defaultModel || ''
  const expiring = expiringChats(core.state?.conversations ?? [], settings?.retentionDays ?? 0)
  const view =
    core.state && settings
      ? {
          state: core.state,
          settings,
          active: session.active,
          status: core.status,
          streaming: core.reply.streaming,
          composer: core.composer
        }
      : null
  const slices = useScreenSlices(view ? sliceInput(core, session, extras, view, model) : null)
  const side = useSideReply({ state: core.state, setState: core.setState, reply: core.reply }, core.state?.activeId)
  const sidebar = useSidebarHandlers(
    {
      setMenu: core.swipe.setMenu,
      openBeside: side.openBeside,
      setSheet: core.overlays.setSheet,
      setProjectId: core.overlays.setProjectId,
      setPendingSearch: core.composer.setPendingSearch,
      setHint: core.composer.setHint,
      setSeenExpiries: core.setSeenExpiries,
      newChat: session.chats.newChat,
      deleteChat: session.chats.deleteChat,
      mutate: session.chats.mutate,
      mergeSnapshot: core.reply.mergeSnapshot
    },
    Boolean(core.state?.automazioni),
    expiring
  )
  if (!core.state || !settings || !notebooks || !slices) return { ready: false as const, language }
  return {
    ready: true as const,
    language,
    state: core.state,
    settings,
    notebooks,
    active: session.active,
    slices,
    side,
    sidebar,
    expiring,
    seenExpiries: core.seenExpiries,
    streaming: core.reply.streaming,
    pendingSearch: core.composer.pendingSearch,
    shell: core.swipe.shell,
    menu: core.swipe.menu,
    setMenu: core.swipe.setMenu,
    setDraft: core.composer.setDraft,
    setProcedure: core.composer.setProcedure,
    setSheet: core.overlays.setSheet,
    mergeSnapshot: core.reply.mergeSnapshot,
    setStatus: core.setStatus,
    setPendingSearch: core.composer.setPendingSearch,
    setHint: core.composer.setHint,
    overlays: core.overlays,
    tries: extras.tries,
    mutate: session.chats.mutate,
    applySettings: extras.applySettings,
    startTry: session.chats.startTry,
    deleted: session.chats.deleted,
    setDeleted: session.chats.setDeleted,
    undoDelete: session.chats.undoDelete,
    saveProject: session.chats.saveProject,
    deleteProject: session.chats.deleteProject
  }
}

/**
 * What one frame of the screen reads. Kept out of the hook so that function stays short.
 *
 * @param core - the shared state
 * @param session - the actions of the open chat
 * @param extras - the tries and the settings actions
 * @param view - the open chat, the settings and the composer
 * @param model - the model of the open chat, or the default one
 * @returns the input of the slices
 */
function sliceInput(
  core: Core,
  session: Session,
  extras: Extras,
  view: {
    state: NonNullable<Core['state']>
    settings: Settings
    active: Session['active']
    status: Core['status']
    streaming: Core['reply']['streaming']
    composer: Core['composer']
  },
  model: string
) {
  return {
    screen: view,
    compacting: session.model.compacting,
    activity: core.reply.activity,
    model,
    unloading: session.model.unloading,
    triesDone: extras.tries.done.size,
    triesKey: [...extras.tries.done].sort().join(','),
    unload: () => void session.model.unload(),
    openSettings: extras.openSettings,
    openTries: () => {
      core.swipe.setMenu(false)
      core.overlays.setSheet('prove')
    },
    actions: {
      mutate: session.chats.mutate,
      mergeSnapshot: core.reply.mergeSnapshot,
      newChat: () => session.chats.newChat(),
      setMenu: core.swipe.setMenu,
      setSheet: core.overlays.setSheet,
      setAutomationSeed: core.overlays.setAutomationSeed,
      send: (
        text?: string,
        source?: PersistedState,
        images?: string[],
        docs?: Attachment[] | null,
        chosen?: ChosenProcedure
      ) => session.sent.send(text, source, images, docs, undefined, undefined, chosen),
      editLast: session.sent.editLast,
      retryLast: session.sent.retryLast,
      decideMemory: session.chats.decideMemory,
      decideAutomation: session.chats.decideAutomation,
      decideEvent: session.chats.decideEvent,
      decideCode: session.chats.decideCode,
      decidePatch: session.chats.decidePatch,
      decidePdf: session.chats.decidePdf,
      decideRevision: session.chats.decideRevision,
      decidePlan: session.chats.decidePlan,
      compact: session.model.compact,
      continueFrom: session.model.continueFrom
    },
    compactError: session.model.compactError,
    notice: core.reply.notice,
    hint: core.composer.hint,
    fix: window.lume.preparazione ? () => core.overlays.setSheet('preparazione') : undefined
  }
}

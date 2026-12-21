// What the sidebar and the expiry notices ask for, put in terms of what the app can do.
import { useMemo } from 'react'
import { useLatest } from './useLatest'
import { expiryMark, type Expiring } from '../../../shared/retention'
import type { PersistedState } from '../../../shared/types'
import { saveSeenExpiries } from '../components/sidebar/seenExpiries'
import type { Expiry, RowCommands, SidebarCommands } from '../components/sidebar/sidebarState'
import type { Sheet } from './sheet'

/** The parts of the app these handlers move. */
type App = {
  setMenu: (open: boolean) => void
  setSheet: (sheet: Sheet) => void
  setProjectId: (id: string) => void
  setPendingSearch: (value: string) => void
  setHint: (value: string) => void
  setSeenExpiries: (marks: string[]) => void
  newChat: (projectId?: string) => Promise<void>
  deleteChat: (id: string) => Promise<void>
  openBeside: (id: string) => void
  mutate: (run: () => Promise<PersistedState>, follow?: boolean) => Promise<void>
  mergeSnapshot: (snapshot: PersistedState) => void
}

/**
 * Builds the handlers of the sidebar and of the expiry notices.
 *
 * @param app the setters and actions of the app
 * @param hasAutomations false with a computer not yet updated, which does not send the list
 * @param expiring chats about to be deleted
 * @returns what can be done to a chat, to the sidebar and to the expiring chats
 */
function sidebarHandlers(
  app: App,
  hasAutomations: boolean,
  expiring: Expiring[]
): { rows: RowCommands; commands: SidebarCommands; expiry: Omit<Expiry, 'list' | 'pinnedCount'> } {
  /** Opens a chat, on the searched words if any. */
  const open = (id: string, search?: string) => {
    app.setPendingSearch(search || '')
    app.setHint('')
    app.setMenu(false)
    void app.mutate(() => window.lume.setActive(id), true)
  }
  /** Pins or unpins a chat. */
  const pin = (id: string, pinned: boolean) => void app.mutate(() => window.lume.fissaConversazione(id, pinned))
  /** Opens the automations with a fresh list. */
  const openAutomations = () => {
    app.setMenu(false)
    app.setSheet('automazioni')
    void window.lume
      .getState()
      .then(app.mergeSnapshot)
      .catch(() => undefined)
  }
  return {
    rows: {
      onSelect: open,
      onBeside: app.openBeside,
      onRename: (id, title) => void app.mutate(() => window.lume.renameConversation(id, title)),
      onDelete: (id) => void app.deleteChat(id),
      onPin: pin,
      onTag: (id, tag) => void app.mutate(() => window.lume.patchConversation(id, { tag: tag ?? 'none' })),
      onMove: (id, quadernoId) => void app.mutate(() => window.lume.patchConversation(id, { quadernoId })),
      onMerge: (id, sourceId) => void app.mutate(() => window.lume.unisciChat(id, sourceId), true),
      onEraseAll: (id) => void window.lume.cancellaChat(id).then((result) => app.mergeSnapshot(result.state))
    },
    commands: {
      onNew: () => void app.newChat(),
      onNewIn: (id) => void app.newChat(id),
      onNewTemporary: () => {
        app.setPendingSearch('')
        app.setHint('')
        app.setMenu(false)
        void app.mutate(() => window.lume.creaChatTemporanea(), true)
      },
      onProject: (id) => {
        app.setMenu(false)
        app.setProjectId(id)
      },
      onRenameProject: (id, name) => void app.mutate(() => window.lume.rinominaProgetto(id, name)),
      onDeleteProject: (id, withChats) => void app.mutate(() => window.lume.eliminaProgetto(id, withChats)),
      onOrder: (kind, ids) =>
        window.lume.riordina(kind, ids.join(',')).then(
          (result) => app.mergeSnapshot(result.state),
          () => undefined
        ),
      onAutomations: hasAutomations ? openAutomations : undefined,
      onClose: () => app.setMenu(false)
    },
    expiry: {
      onShow: () => app.setSheet('scadenze'),
      onDismiss: () => {
        const marks = expiring.map(({ chat }) => expiryMark(chat))
        saveSeenExpiries(marks)
        app.setSeenExpiries(marks)
      },
      onOpen: (id) => {
        app.setSheet(null)
        open(id)
      },
      onPin: (id) => pin(id, true),
      onClose: () => app.setSheet(null)
    }
  }
}

/**
 * The sidebar handlers, kept while the expiring chats stay the same.
 * The app's functions are read at the moment of the click, so a new function each render
 * does not rebuild the list of chats.
 *
 * @param app the setters and actions of the app
 * @param hasAutomations false with a computer not yet updated
 * @param expiring chats about to be deleted
 * @returns what can be done to a chat, to the sidebar and to the expiring chats
 */
export function useSidebarHandlers(app: App, hasAutomations: boolean, expiring: Expiring[]) {
  const latestApp = useLatest(app)
  const stable = useMemo<App>(
    () => ({
      setMenu: (open) => latestApp.current.setMenu(open),
      setSheet: (sheet) => latestApp.current.setSheet(sheet),
      setProjectId: (id) => latestApp.current.setProjectId(id),
      setPendingSearch: (value) => latestApp.current.setPendingSearch(value),
      setHint: (value) => latestApp.current.setHint(value),
      setSeenExpiries: (marks) => latestApp.current.setSeenExpiries(marks),
      newChat: (projectId) => latestApp.current.newChat(projectId),
      deleteChat: (id) => latestApp.current.deleteChat(id),
      openBeside: (id) => latestApp.current.openBeside(id),
      mutate: (run, follow) => latestApp.current.mutate(run, follow),
      mergeSnapshot: (snapshot) => latestApp.current.mergeSnapshot(snapshot)
    }),
    [latestApp]
  )
  const expiryKey = expiring.map(({ chat }) => `${chat.id}:${chat.updatedAt}`).join('|')
  // expiryKey stands in for the list: the same chats at the same moments keep the same handlers.
  // oxlint-disable-next-line react-hooks/exhaustive-deps -- expiryKey is the list's signature
  return useMemo(() => sidebarHandlers(stable, hasAutomations, expiring), [stable, hasAutomations, expiryKey])
}

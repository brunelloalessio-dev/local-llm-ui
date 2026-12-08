// What the sidebar and the expiry notices ask for, put in terms of what the app can do.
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
export function sidebarHandlers(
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
      onRename: (id, title) => void app.mutate(() => window.lume.renameConversation(id, title)),
      onDelete: (id) => void app.deleteChat(id),
      onPin: pin,
      onMove: (id, quadernoId) => void app.mutate(() => window.lume.patchConversation(id, { quadernoId }))
    },
    commands: {
      onNew: () => void app.newChat(),
      onNewIn: (id) => void app.newChat(id),
      onProject: (id) => {
        app.setMenu(false)
        app.setProjectId(id)
      },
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

import type { Dispatch, SetStateAction } from 'react'
import type { expiringChats } from '../../../shared/retention'
import type { FirstTry } from '../../../shared/firstTries'
import { baseNotebook } from '../../../shared/notebooks'
import type { OllamaStatus, PersistedState, Settings } from '../../../shared/types'
import { AutomationsSheet } from '../components/automations/AutomationsSheet'
import { SetupSheet } from '../components/onboarding/SetupSheet'
import { FirstTries, type useFirstTries } from '../components/onboarding/FirstTries'
import { FirstChoices } from '../components/onboarding/FirstChoices'
import { SettingsModal } from '../components/settings/SettingsModal'
import { DeletedChatBar } from '../components/sidebar/DeletedChatBar'
import { ExpiringChats } from '../components/sidebar/ExpiringChats'
import { ProjectSheet, type ProjectData } from '../components/sidebar/ProjectSheet'
import type { Sheet } from './sheet'

/**
 * Everything that opens over the chat: sheets, settings and the «deleted» notice.
 *
 * @param props.state Chats, settings and automations.
 * @param props.settings Settings with the projects already tidied up.
 * @param props.sheet The open sheet, with `setSheet`.
 * @param props.settingsOpen Whether the settings are open, with `setSettingsOpen`.
 * @param props.projectId Project whose sheet is open (empty string for a new one), with `setProjectId`.
 * @param props.deleted Chat just deleted, with `setDeleted` and `undoDelete`.
 * @param props.saveProject Creates or changes a project.
 * @param props.deleteProject Deletes a project.
 * @param props.expiring Chats about to be deleted for their age.
 * @param props.pinnedCount How many chats are pinned.
 * @param props.streaming Answer in progress, if any.
 * @param props.tries Which first tries are done.
 * @param props.setStatus Sets the status of the model.
 * @param props.setPendingSearch Sets the words to search for when a chat opens.
 * @param props.setHint Sets the hint shown to the user.
 * @param props.setMenu Opens or closes the phone menu.
 * @param props.mutate Runs an operation and shows the new state.
 * @param props.mergeSnapshot Takes a new state from the computer.
 * @param props.applySettings Saves some settings.
 * @param props.finishChoices Called after the first-run questions.
 * @param props.closeSetup Closes the checklist.
 * @param props.startTry Starts one of the first tries.
 */
export function AppSheets({
  state,
  settings,
  sheet,
  setSheet,
  settingsOpen,
  setSettingsOpen,
  projectId,
  setProjectId,
  deleted,
  setDeleted,
  undoDelete,
  saveProject,
  deleteProject,
  expiring,
  pinnedCount,
  streaming,
  tries,
  setStatus,
  setPendingSearch,
  setHint,
  setMenu,
  mutate,
  mergeSnapshot,
  applySettings,
  finishChoices,
  closeSetup,
  startTry
}: {
  state: PersistedState
  settings: Settings
  sheet: Sheet
  setSheet: (sheet: Sheet) => void
  settingsOpen: boolean
  setSettingsOpen: (open: boolean) => void
  projectId: string | null
  setProjectId: (id: string | null) => void
  deleted: { id: string; aperta: boolean } | null
  setDeleted: (value: null) => void
  undoDelete: () => Promise<void>
  saveProject: (id: string, data: ProjectData) => Promise<void>
  deleteProject: (id: string) => Promise<void>
  expiring: ReturnType<typeof expiringChats>
  pinnedCount: number
  streaming: { conversationId: string; messageId: string } | null
  tries: ReturnType<typeof useFirstTries>
  setStatus: Dispatch<SetStateAction<OllamaStatus | null>>
  setPendingSearch: (value: string) => void
  setHint: (value: string) => void
  setMenu: (open: boolean) => void
  mutate: (run: () => Promise<PersistedState>, follow?: boolean) => Promise<void>
  mergeSnapshot: (snapshot: PersistedState, openId?: string | null) => void
  applySettings: (patch: Partial<Settings>) => void
  finishChoices: () => void
  closeSetup: () => void
  startTry: (firstTry: FirstTry) => Promise<void>
}) {
  return (
    <>
      {deleted && (
        <DeletedChatBar key={deleted.id} onUndo={() => void undoDelete()} onExpire={() => setDeleted(null)} />
      )}
      {settingsOpen && (
        <SettingsModal
          initial={settings}
          onClose={() => setSettingsOpen(false)}
          onSave={(edited) => {
            // ! A phone may have changed the projects while this was open: only the rest is saved from here.
            const mine = baseNotebook(edited.quaderni || settings.quaderni)
            const notebooks = settings.quaderni.map((notebook) => (notebook.id === mine.id ? mine : notebook))
            void window.lume.saveSettings({ ...edited, quaderni: notebooks }).then((snapshot) => {
              mergeSnapshot(snapshot)
              setSettingsOpen(false)
              void window.lume.ollamaStatus().then(setStatus)
            })
          }}
          onImported={(snapshot) => {
            mergeSnapshot(snapshot, snapshot.activeId)
            setSettingsOpen(false)
          }}
          onCheckSetup={
            window.lume.preparazione
              ? () => {
                  setSettingsOpen(false)
                  setSheet('preparazione')
                }
              : undefined
          }
        />
      )}
      {projectId !== null && (
        <ProjectSheet
          key={projectId}
          project={settings.quaderni.find((notebook) => notebook.id === projectId) ?? null}
          onSave={(data) => void saveProject(projectId, data)}
          onDelete={() => void deleteProject(projectId)}
          onClose={() => setProjectId(null)}
        />
      )}
      {sheet === 'scadenze' && (
        <ExpiringChats
          list={expiring}
          pinnedCount={pinnedCount}
          onOpen={(id) => {
            setSheet(null)
            setPendingSearch('')
            setHint('')
            setMenu(false)
            void mutate(() => window.lume.setActive(id), true)
          }}
          onPin={(id) => void mutate(() => window.lume.fissaConversazione(id, true))}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet === 'automazioni' && (
        <AutomationsSheet
          automations={state.automazioni ?? []}
          notebooks={settings.quaderni}
          readOnly={window.lume.kind === 'remote' && !settings.richiediCodice}
          busy={streaming !== null}
          onState={mergeSnapshot}
          onOpenChat={(chatId, snapshot) => {
            setSheet(null)
            setPendingSearch('')
            setHint('')
            mergeSnapshot(snapshot, chatId)
            void mutate(() => window.lume.setActive(chatId), true)
          }}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet === 'scelte' && <FirstChoices settings={settings} onSettings={applySettings} onDone={finishChoices} />}
      {sheet === 'preparazione' && (
        <SetupSheet settings={settings} onSettings={applySettings} onClose={closeSetup} />
      )}
      {sheet === 'prove' && (
        <FirstTries
          done={tries.done}
          settings={settings}
          onSettings={applySettings}
          onPhoneConnected={tries.markPhone}
          onTry={(firstTry) => void startTry(firstTry)}
          onCheckSetup={window.lume.preparazione ? () => setSheet('preparazione') : undefined}
          onClose={() => setSheet(null)}
        />
      )}
    </>
  )
}

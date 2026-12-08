import type { Dispatch, SetStateAction } from 'react'
import type { expiringChats } from '../../../shared/retention'
import type { FirstTry } from '../../../shared/firstTries'
import { baseNotebook } from '../../../shared/notebooks'
import type { OllamaStatus, PersistedState, Settings } from '../../../shared/types'
import { AutomazioniFoglio } from '../components/automations/AutomazioniFoglio'
import { Preparazione } from '../components/onboarding/Preparazione'
import { PrimeProve, type useProve } from '../components/onboarding/PrimeProve'
import { PrimeScelte } from '../components/onboarding/PrimeScelte'
import { SettingsModal } from '../components/settings/SettingsModal'
import { ChatEliminata } from '../components/sidebar/ChatEliminata'
import { ChatInScadenza } from '../components/sidebar/ChatInScadenza'
import { ProgettoFoglio, type DatiProgetto } from '../components/sidebar/ProgettoFoglio'
import type { Sheet } from './sheet'

/**
 * Everything that opens over the chat: sheets, settings and the «deleted» notice.
 *
 * @param props.state Chats, settings and automations.
 * @param props.impostazioni Settings with the projects already tidied up.
 * @param props.foglio The open sheet, with `setFoglio`.
 * @param props.settingsOpen Whether the settings are open, with `setSettingsOpen`.
 * @param props.progetto Project whose sheet is open (empty string for a new one), with `setProgetto`.
 * @param props.eliminata Chat just deleted, with `setEliminata` and `annullaElimina`.
 * @param props.salvaProgetto Creates or changes a project.
 * @param props.eliminaProgetto Deletes a project.
 * @param props.scadenze Chats about to be deleted for their age.
 * @param props.fissate How many chats are pinned.
 * @param props.streaming Answer in progress, if any.
 * @param props.prove Which first tries are done.
 * @param props.setStatus Sets the status of the model.
 * @param props.setCercaPronta Sets the words to search for when a chat opens.
 * @param props.setSuggerimento Sets the hint shown to the user.
 * @param props.setMenu Opens or closes the phone menu.
 * @param props.mutate Runs an operation and shows the new state.
 * @param props.mergeSnapshot Takes a new state from the computer.
 * @param props.salvaImpostazioni Saves some settings.
 * @param props.fineScelte Called after the first-run questions.
 * @param props.chiudiPreparazione Closes the checklist.
 * @param props.faiProva Starts one of the first tries.
 */
export function AppSheets({
  state,
  impostazioni,
  foglio,
  setFoglio,
  settingsOpen,
  setSettingsOpen,
  progetto,
  setProgetto,
  eliminata,
  setEliminata,
  annullaElimina,
  salvaProgetto,
  eliminaProgetto,
  scadenze,
  fissate,
  streaming,
  prove,
  setStatus,
  setCercaPronta,
  setSuggerimento,
  setMenu,
  mutate,
  mergeSnapshot,
  salvaImpostazioni,
  fineScelte,
  chiudiPreparazione,
  faiProva
}: {
  state: PersistedState
  impostazioni: Settings
  foglio: Sheet
  setFoglio: (sheet: Sheet) => void
  settingsOpen: boolean
  setSettingsOpen: (open: boolean) => void
  progetto: string | null
  setProgetto: (id: string | null) => void
  eliminata: { id: string; aperta: boolean } | null
  setEliminata: (value: null) => void
  annullaElimina: () => Promise<void>
  salvaProgetto: (id: string, data: DatiProgetto) => Promise<void>
  eliminaProgetto: (id: string) => Promise<void>
  scadenze: ReturnType<typeof expiringChats>
  fissate: number
  streaming: { conversationId: string; messageId: string } | null
  prove: ReturnType<typeof useProve>
  setStatus: Dispatch<SetStateAction<OllamaStatus | null>>
  setCercaPronta: (value: string) => void
  setSuggerimento: (value: string) => void
  setMenu: (open: boolean) => void
  mutate: (run: () => Promise<PersistedState>, segui?: boolean) => Promise<void>
  mergeSnapshot: (snapshot: PersistedState, apri?: string | null) => void
  salvaImpostazioni: (patch: Partial<Settings>) => void
  fineScelte: () => void
  chiudiPreparazione: () => void
  faiProva: (prova: FirstTry) => Promise<void>
}) {
  return (
    <>
      {eliminata && (
        <ChatEliminata key={eliminata.id} onAnnulla={() => void annullaElimina()} onFine={() => setEliminata(null)} />
      )}
      {settingsOpen && (
        <SettingsModal
          initial={impostazioni}
          onClose={() => setSettingsOpen(false)}
          onSave={(settings) => {
            // ! A phone may have changed the projects while this was open: only the rest is saved from here.
            const mine = baseNotebook(settings.quaderni || impostazioni.quaderni)
            const notebooks = impostazioni.quaderni.map((notebook) => (notebook.id === mine.id ? mine : notebook))
            void window.lume.saveSettings({ ...settings, quaderni: notebooks }).then((snapshot) => {
              mergeSnapshot(snapshot)
              setSettingsOpen(false)
              void window.lume.ollamaStatus().then(setStatus)
            })
          }}
          onImported={(snapshot) => {
            mergeSnapshot(snapshot, snapshot.activeId)
            setSettingsOpen(false)
          }}
          onControlla={
            window.lume.preparazione
              ? () => {
                  setSettingsOpen(false)
                  setFoglio('preparazione')
                }
              : undefined
          }
        />
      )}
      {progetto !== null && (
        <ProgettoFoglio
          key={progetto}
          progetto={impostazioni.quaderni.find((notebook) => notebook.id === progetto) ?? null}
          onSave={(data) => void salvaProgetto(progetto, data)}
          onDelete={() => void eliminaProgetto(progetto)}
          onClose={() => setProgetto(null)}
        />
      )}
      {foglio === 'scadenze' && (
        <ChatInScadenza
          lista={scadenze}
          fissate={fissate}
          onApri={(id) => {
            setFoglio(null)
            setCercaPronta('')
            setSuggerimento('')
            setMenu(false)
            void mutate(() => window.lume.setActive(id), true)
          }}
          onFissa={(id) => void mutate(() => window.lume.fissaConversazione(id, true))}
          onClose={() => setFoglio(null)}
        />
      )}
      {foglio === 'automazioni' && (
        <AutomazioniFoglio
          automazioni={state.automazioni ?? []}
          quaderni={impostazioni.quaderni}
          soloGuardare={window.lume.kind === 'remote' && !impostazioni.richiediCodice}
          occupata={streaming !== null}
          onStato={mergeSnapshot}
          onApri={(chatId, snapshot) => {
            setFoglio(null)
            setCercaPronta('')
            setSuggerimento('')
            mergeSnapshot(snapshot, chatId)
            void mutate(() => window.lume.setActive(chatId), true)
          }}
          onClose={() => setFoglio(null)}
        />
      )}
      {foglio === 'scelte' && <PrimeScelte settings={impostazioni} onSettings={salvaImpostazioni} onFine={fineScelte} />}
      {foglio === 'preparazione' && (
        <Preparazione settings={impostazioni} onSettings={salvaImpostazioni} onClose={chiudiPreparazione} />
      )}
      {foglio === 'prove' && (
        <PrimeProve
          fatte={prove.fatte}
          settings={impostazioni}
          onSettings={salvaImpostazioni}
          onCollegato={prove.collegato}
          onProva={(prova) => void faiProva(prova)}
          onControlla={window.lume.preparazione ? () => setFoglio('preparazione') : undefined}
          onClose={() => setFoglio(null)}
        />
      )}
    </>
  )
}

import type { Settings } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { Sheet } from '../common/Sheet'
import { SetupList } from './SetupList'
import { checklistRows } from './setupRows'
import { useSetupChecklist } from './useSetupChecklist'

/**
 * The checklist: what is there, what is missing, and the button to fix it.
 * Rows: what is in the way, then model server, model, a test answer, web search and phone.
 *
 * ! Only in the window: downloading and installing must not be reachable from the network.
 *
 * @param props.settings current settings
 * @param props.onSettings saves a change to the settings
 * @returns the sheet with the list
 */
export function SetupSheet({
  settings,
  onSettings
}: {
  settings: Settings
  onSettings: (patch: Partial<Settings>) => void
}) {
  const { lingua: language, testi } = useLanguage()
  const setup = useSetupChecklist()
  const labels = testi.setup
  const list = setup.data
    ? checklistRows({
        state: setup.data,
        network: setup.network,
        settings,
        onSettings,
        labels,
        language,
        downloading: setup.downloading,
        download: setup.download,
        chooseModel: setup.chooseModel,
        trying: setup.trying,
        trial: setup.trial,
        tryReply: setup.tryReply,
        installing: setup.installing,
        prepareSearch: setup.prepareSearch,
        phoneOpen: setup.phoneOpen,
        togglePhone: setup.togglePhone,
        read: () => void setup.read()
      })
    : []
  const done = list.filter((row) => row.status === 'ok').length
  const left = list.length - done
  const subtitle = !setup.data ? labels.checking : left === 0 ? labels.allSet : labels.progress(done, left)
  return (
    <div lang={language} className="contents">
      <Sheet title={labels.title} subtitle={subtitle}>
        <SetupList rows={list} checking={setup.checking} onRecheck={setup.recheck} />
      </Sheet>
    </div>
  )
}

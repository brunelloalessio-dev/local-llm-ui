import { needsInput, type Automation, type ReadyAutomation } from '../../../../shared/automations'
import { AutomationRow } from './AutomationRow'
import { draftOf } from './automationDraft'
import { useAutomationSheetState } from './automationSheet'

/**
 * The ready-made automations, to switch on with a touch or to open first.
 *
 * @param props.ready the ones not saved yet
 * @param props.untouched the digest Fioca puts there by itself, never switched on
 * @returns the rows
 */
export function ReadyAutomations({ ready, untouched }: { ready: ReadyAutomation[]; untouched: Automation[] }) {
  const { texts, show, toggleCandle } = useAutomationSheetState()
  /** Opens one in the form. Saved from there it starts switched on, like every new automation. */
  const open = (preset: ReadyAutomation) =>
    show({
      ...preset,
      attiva: true,
      folder: '',
      procedureId: '',
      model: '',
      notes: '',
      onlyIfChanged: preset.onlyIfChanged === true
    })
  return (
    <ul className="space-y-2">
      {untouched.map((automation) => (
        <AutomationRow
          key={automation.id}
          automation={automation}
          onToggle={() => toggleCandle(automation)}
          onOpen={() => show(draftOf(automation, texts))}
        />
      ))}
      {ready.map((preset) => (
        <AutomationRow
          key={preset.id}
          automation={preset}
          // One with a blank to fill in (a page address) or a project to check opens the sheet instead.
          onToggle={() => (needsInput(preset) ? open(preset) : toggleCandle(preset))}
          // Saved from the sheet it starts switched on, like every new automation.
          onOpen={() => open(preset)}
        />
      ))}
    </ul>
  )
}

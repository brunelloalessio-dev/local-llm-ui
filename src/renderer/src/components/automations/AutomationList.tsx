import { readyToShow } from '../../../../shared/automations'
import { AUTOMATION_GROUPS, groupedAutomations, isUntouched } from '../../../../shared/automationGroups'
import { Sheet } from '../common/Sheet'
import { AutomationGroupList } from './AutomationGroupList'
import { AutomationPause } from './AutomationPause'
import { newDraft } from './automationDraft'
import { ReadyAutomations } from './ReadyAutomations'
import { useAutomationSheetState } from './automationSheet'
import { useProjectDocuments } from '../sidebar/projectDocsStore'

/**
 * The list of automations, in three groups: one candle each, lit or unlit. The ready-made ones
 * not switched on yet show only when asked for.
 *
 * @returns the list inside the sheet
 */
export function AutomationList() {
  const sheet = useAutomationSheetState()
  const { automations, readOnly, texts, errorText, show, browsing, setBrowsing, putOut } = sheet
  // Whoever can only look could not switch them on.
  // Read here too: on a phone the sidebar that keeps them fresh may not be open.
  const documents = useProjectDocuments(automations.length)
  const ready = readOnly ? [] : readyToShow(automations, texts, Object.keys(documents))
  // Switched on and put out again while the sheet is open, it stays in the list.
  const untouched = automations.filter((one) => isUntouched(one) && !putOut.has(one.id))
  const mine = automations.filter((one) => !untouched.includes(one))
  const groups = groupedAutomations(mine, putOut)
  const readyCount = ready.length + (readOnly ? 0 : untouched.length)
  return (
    <Sheet title={texts.title} subtitle={texts.subtitle}>
      <div className="space-y-2 text-sm">
        <AutomationPause />
        {!mine.length && <p className="py-3 text-white/70">{texts.none}</p>}
        {AUTOMATION_GROUPS.map((group) => (
          <AutomationGroupList key={group} group={group} automations={groups[group]} />
        ))}
        {browsing && <ReadyAutomations ready={ready} untouched={untouched} />}
        {readyCount > 0 && (
          <button
            type="button"
            aria-expanded={browsing}
            onClick={() => setBrowsing(!browsing)}
            className="min-h-9 py-1 w-full rounded-lg text-sm text-white hover:bg-white/10"
          >
            {browsing ? texts.hideReady : texts.showReady(readyCount)}
          </button>
        )}
        {errorText && <p className="text-xs leading-5 text-red-300">{errorText}</p>}
        {readOnly ? (
          <p className="pt-1 text-xs leading-5 text-white/70">{texts.readOnlyNote}</p>
        ) : (
          <button
            type="button"
            onClick={() => show(newDraft())}
            className="min-h-9 py-1 text-sm tono press w-full rounded-full font-medium"
          >
            {texts.lightNew}
          </button>
        )}
      </div>
    </Sheet>
  )
}

import { needsInput, readyToShow } from '../../../../shared/automations'
import { Sheet } from '../common/Sheet'
import { AutomationPause } from './AutomationPause'
import { AutomationRow } from './AutomationRow'
import { draftOf, newDraft } from './automationDraft'
import { useAutomationSheetState } from './automationSheet'
import { useProjectDocuments } from '../sidebar/projectDocsStore'

/**
 * The list of automations: one candle each, lit or unlit. The ready-made ones
 * not switched on yet show only when asked for.
 *
 * @returns the list inside the sheet
 */
export function AutomationList() {
  const sheet = useAutomationSheetState()
  const { automations, readOnly, texts, errorText, show, toggleCandle, browsing, setBrowsing } = sheet
  // Whoever can only look could not switch them on.
  // Read here too: on a phone the sidebar that keeps them fresh may not be open.
  const documents = useProjectDocuments(automations.length)
  const ready = readOnly ? [] : readyToShow(automations, texts, Object.keys(documents))
  const presets = browsing ? ready : []
  return (
    <Sheet title={texts.title} subtitle={texts.subtitle}>
      <div className="space-y-2 text-sm">
        <AutomationPause />
        {!automations.length && <p className="py-3 text-white/70">{texts.none}</p>}
        <ul className="space-y-2">
          {/* A single list: so a ready-made one, once switched on, stays the same row. */}
          {[
            ...automations.map((automation) => (
              <AutomationRow
                key={automation.id}
                automation={automation}
                onToggle={() => toggleCandle(automation)}
                onOpen={() => show(draftOf(automation, texts))}
              />
            )),
            ...presets.map((preset) => (
              <AutomationRow
                key={preset.id}
                automation={preset}
                // One with a blank to fill in (a page address) or a project to check opens the sheet instead.
                onToggle={() =>
                  needsInput(preset)
                    ? show({
                        ...preset,
                        attiva: true,
                        folder: '',
                        procedureId: '',
                        model: '',
                        notes: '',
                        onlyIfChanged: preset.onlyIfChanged === true
                      })
                    : toggleCandle(preset)
                }
                // Saved from the sheet it starts switched on, like every new automation.
                onOpen={() =>
                  show({
                    ...preset,
                    attiva: true,
                    folder: '',
                    procedureId: '',
                    model: '',
                    notes: '',
                    onlyIfChanged: preset.onlyIfChanged === true
                  })
                }
              />
            ))
          ]}
        </ul>
        {ready.length > 0 && (
          <button
            type="button"
            aria-expanded={browsing}
            onClick={() => setBrowsing(!browsing)}
            className="min-h-9 py-1 w-full rounded-lg text-sm text-white hover:bg-white/10"
          >
            {browsing ? texts.hideReady : texts.showReady(ready.length)}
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

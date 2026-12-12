import { needsInput, readyToShow } from '../../../../shared/automations'
import { Sheet } from '../common/Sheet'
import { AutomationRow } from './AutomationRow'
import { draftOf, newDraft } from './automationDraft'
import { useAutomationSheetState } from './automationSheet'

/**
 * The list of automations: one candle each, lit or unlit, and the ready-made ones still off.
 *
 * @returns the list inside the sheet
 */
export function AutomationList() {
  const { automations, readOnly, texts, errorText, show, toggleCandle } = useAutomationSheetState()
  // Whoever can only look could not switch them on.
  const presets = readOnly ? [] : readyToShow(automations, texts)
  return (
    <Sheet title={texts.title} subtitle={texts.subtitle}>
      <div className="space-y-2 text-sm">
        {!automations.length && <p className="py-3 text-white/60">{texts.none}</p>}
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
                // One with a blank to fill in (a page address) opens the sheet instead of starting empty.
                onToggle={() =>
                  needsInput(preset)
                    ? show({ ...preset, attiva: true, folder: '', procedureId: '', notes: '', onlyIfChanged: true })
                    : toggleCandle(preset)
                }
                // Saved from the sheet it starts switched on, like every new automation.
                onOpen={() =>
                  show({
                    ...preset,
                    attiva: true,
                    folder: '',
                    procedureId: '',
                    notes: '',
                    onlyIfChanged: preset.onlyIfChanged === true
                  })
                }
              />
            ))
          ]}
        </ul>
        {errorText && <p className="text-xs leading-5 text-red-300">{errorText}</p>}
        {readOnly ? (
          <p className="pt-1 text-xs leading-5 text-white/50">{texts.readOnlyNote}</p>
        ) : (
          <button
            type="button"
            onClick={() => show(newDraft())}
            className="tono press w-full rounded-full py-2.5 font-medium"
          >
            {texts.lightNew}
          </button>
        )}
      </div>
    </Sheet>
  )
}

import { opensSheet } from '../../../../shared/automations'
import { useAutomationSheetState } from './automationSheet'

/**
 * Name, request and time of the automation being written.
 *
 * @returns the three fields, or only the time for the morning sheet and the diary
 */
export function AutomationFields() {
  const { draft, texts, update } = useAutomationSheetState()
  if (!draft) return null
  // The morning sheet and the diary have their own name and ask nothing of the model: only the hour can change.
  const fixed = opensSheet(draft.id)
  return (
    <>
      {!fixed && (
        <>
          <label className="block">
            <span className="mb-1 block text-xs text-white/70">{texts.name}</span>
            <input
              value={draft.nome}
              maxLength={40}
              placeholder={texts.namePlaceholder}
              onChange={(event) => update('nome', event.target.value)}
              className="field"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs text-white/70">{texts.request}</span>
            <textarea
              value={draft.richiesta}
              maxLength={4000}
              rows={4}
              placeholder={texts.requestPlaceholder}
              onChange={(event) => update('richiesta', event.target.value)}
              className="field resize-y"
            />
          </label>
        </>
      )}
      {!draft.beforeEvent && (
        <label className="block">
          <span className="mb-1 block text-xs text-white/70">{texts.time}</span>
          <input
            type="time"
            value={draft.ora}
            onChange={(event) => update('ora', event.target.value)}
            className="field w-32"
          />
        </label>
      )}
    </>
  )
}

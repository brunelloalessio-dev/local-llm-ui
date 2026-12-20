import { EVENT_LEAD_MINUTES } from '../../../../shared/limits'
import { useAutomationSheetState } from './automationSheet'

/**
 * When the automation starts: «At a time» (the time and days below) or «Before an event» of the
 * Calendar, with how many minutes before. Choosing the event fills the request when it is empty.
 * No props: it reads and writes the draft of the sheet.
 *
 * @returns the field
 */
export function AutomationTrigger() {
  const { draft, texts, show } = useAutomationSheetState()
  if (!draft) return null
  const lead = draft.beforeEvent
  /** Changes how it starts; the request gets its ready-made text when it was empty. */
  const choose = (next: number | undefined) =>
    show({
      ...draft,
      beforeEvent: next,
      richiesta: next && !draft.richiesta.trim() ? texts.beforeEventRequest : draft.richiesta
    })
  const chip = (active: boolean) =>
    `min-h-9 py-1 rounded-full px-3 text-sm ${active ? 'tono' : 'text-white hover:bg-white/10'}`
  return (
    <div>
      <span className="mb-1 block text-xs text-white/70">{texts.trigger}</span>
      <div className="mb-2 flex flex-wrap gap-1.5" role="group" aria-label={texts.trigger}>
        <button type="button" aria-pressed={!lead} onClick={() => choose(undefined)} className={chip(!lead)}>
          {texts.atTime}
        </button>
        <button
          type="button"
          aria-pressed={Boolean(lead)}
          onClick={() => choose(lead ?? 15)}
          className={chip(Boolean(lead))}
        >
          {texts.beforeEventChoice}
        </button>
      </div>
      {lead && (
        <>
          <div className="mb-2 flex flex-wrap gap-1.5" role="group" aria-label={texts.beforeEventChoice}>
            {EVENT_LEAD_MINUTES.map((minutes) => (
              <button
                key={minutes}
                type="button"
                aria-pressed={lead === minutes}
                onClick={() => choose(minutes)}
                className={chip(lead === minutes)}
              >
                {texts.beforeMinutes(minutes)}
              </button>
            ))}
          </div>
          <p className="text-xs leading-5 text-white/70">{texts.beforeEventHint}</p>
        </>
      )}
    </div>
  )
}

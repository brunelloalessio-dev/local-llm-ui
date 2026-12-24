import type { Automation } from '../../../../shared/automations'
import { nextStep } from '../../../../shared/automationGroups'
import { useAutomationSheetState } from './automationSheet'

/**
 * The button of an automation that waits: opens the answer it wrote, or runs it again when it was missed or went wrong.
 *
 * @param props.automation one of the group «To look at»
 * @returns the button
 */
export function AutomationNextStep({ automation }: { automation: Automation }) {
  const { texts, busy, chats, onOpenRun, runAgain } = useAutomationSheetState()
  const step = nextStep(automation, new Set(chats.map(({ id }) => id)))
  if (step === 'again')
    return (
      <button
        type="button"
        className="btn btn-outline mr-3 shrink-0 self-center"
        disabled={busy}
        onClick={() => void runAgain(automation)}
      >
        {texts.runMissed}
      </button>
    )
  return (
    <button type="button" className="btn btn-outline mr-3 shrink-0 self-center" onClick={() => onOpenRun(step.chatId)}>
      {texts.historyOpen}
    </button>
  )
}

import { ChevronRight } from 'lucide-react'
import type { Automation } from '../../../../shared/automations'
import type { AutomationGroup } from '../../../../shared/automationGroups'
import { AutomationRow } from './AutomationRow'
import { draftOf } from './automationDraft'
import { useAutomationSheetState } from './automationSheet'

/**
 * One group of the list, under its name and how many there are. «Finished» is folded away until asked for;
 * those that wait, when more than one, can be marked as seen together.
 *
 * @param props.group which group
 * @param props.automations the ones in it
 * @returns the group, or nothing when it is empty
 */
export function AutomationGroupList({ group, automations }: { group: AutomationGroup; automations: Automation[] }) {
  const { texts, show, toggleCandle, markSeen, markAllSeen } = useAutomationSheetState()
  if (!automations.length) return null
  const heading = (
    <>
      <span className="font-semibold">{texts.groups[group]}</span>{' '}
      <span className="text-xs tabular-nums text-white/70">{automations.length}</span>
    </>
  )
  const rows = (
    <ul className="space-y-2">
      {automations.map((automation) => (
        <AutomationRow
          key={automation.id}
          automation={automation}
          onToggle={() => toggleCandle(automation)}
          onOpen={() => {
            // Its history is in there: whoever opens it has looked.
            if (automation.unseen) markSeen(automation.id)
            show(draftOf(automation, texts))
          }}
        />
      ))}
    </ul>
  )
  if (group === 'finished')
    return (
      <details className="group">
        <summary className="flex min-h-9 cursor-pointer items-center gap-1 py-1.5">
          <span>{heading}</span>
          <ChevronRight size={14} aria-hidden="true" className="transition-transform group-open:rotate-90" />
        </summary>
        {rows}
      </details>
    )
  return (
    <section aria-label={texts.groups[group]}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="py-1.5">{heading}</h3>
        {group === 'waiting' && automations.length > 1 && (
          <button type="button" className="btn btn-ghost" onClick={() => void markAllSeen()}>
            {texts.allSeen}
          </button>
        )}
      </div>
      {rows}
    </section>
  )
}

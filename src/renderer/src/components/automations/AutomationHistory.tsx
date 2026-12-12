import { automationRuns, shortDuration } from '../../../../shared/automationRuns'
import { useAutomations } from './automationsState'
import { useAutomationSheetState } from './automationSheet'

/**
 * The last runs of the automation that is open: when, how long, how it ended, and the chat to open.
 * Read from the chats the automation wrote, so it needs nothing saved.
 *
 * @returns the list, or nothing for an automation not saved yet
 */
export function AutomationHistory() {
  const { chats, onOpenRun } = useAutomations()
  const { saved, texts } = useAutomationSheetState()
  if (!saved) return null
  const runs = automationRuns(chats, saved.id)
  return (
    <section aria-label={texts.history} className="space-y-1.5 pt-2">
      <h3 className="text-xs font-medium uppercase tracking-wide text-white/50">{texts.history}</h3>
      {runs.length === 0 && <p className="text-xs text-white/50">{texts.historyNone}</p>}
      <ul className="space-y-1.5">
        {runs.map((run) => {
          const when = new Date(run.at)
          return (
            <li key={run.chatId} className="flex items-start gap-2 rounded-xl bg-white/[0.05] px-3 py-2">
              <div className="min-w-0 flex-1">
                <p className={`text-xs ${run.failed ? 'text-red-300' : 'text-white/70'}`}>
                  {texts.moment(when, new Date().toDateString() === when.toDateString())} ·{' '}
                  {shortDuration(run.durationMs)}
                  {run.failed ? ` · ${texts.historyFailed}` : ''}
                </p>
                {run.preview && <p className="truncate text-xs text-white/50">{run.preview}</p>}
              </div>
              <button
                type="button"
                onClick={() => onOpenRun(run.chatId)}
                className="press shrink-0 rounded-full px-2.5 py-1 text-xs text-white/70 hover:bg-white/10 hover:text-white"
              >
                {texts.historyOpen}
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

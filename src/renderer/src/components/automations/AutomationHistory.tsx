import { automationRuns, shortDuration } from '../../../../shared/automationRuns'
import { useAutomations } from './automationsState'
import { useAutomationSheetState } from './automationSheet'

/**
 * The last runs of the automation that is open: when, how long, how it ended, and the chat to open. One missed with
 * the computer off says so, and the latest can be made now.
 * From the history the computer keeps, plus the chats written before it existed.
 *
 * @returns the list, or nothing for an automation not saved yet
 */
export function AutomationHistory() {
  const { chats, onOpenRun } = useAutomations()
  const { saved, texts, busy, tryNow } = useAutomationSheetState()
  if (!saved) return null
  const runs = automationRuns(chats, saved.id, saved.log)
  return (
    <section aria-label={texts.history} className="space-y-1.5 pt-2">
      <h3 className="text-xs font-medium uppercase tracking-wide text-white/70">{texts.history}</h3>
      {runs.length === 0 && <p className="text-xs text-white/70">{texts.historyNone}</p>}
      <ul className="space-y-1.5">
        {runs.map((run) => {
          const when = new Date(run.at)
          return (
            <li key={run.at} className="flex items-start gap-2 rounded-xl bg-white/[0.05] px-3 py-2">
              <div className="min-w-0 flex-1">
                <p className={`text-xs ${run.failed ? 'text-red-300' : 'text-white/70'}`}>
                  {texts.moment(when, new Date().toDateString() === when.toDateString())} ·{' '}
                  {run.missed ? texts.historyMissed(texts.missedWhy[run.missed]) : shortDuration(run.durationMs)}
                  {run.failed ? ` · ${texts.historyFailed}` : ''}
                </p>
                {run.preview && <p className="truncate text-xs text-white/70">{run.preview}</p>}
              </div>
              {run.canRunNow && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void tryNow()}
                  className="btn btn-outline shrink-0"
                >
                  {texts.runMissed}
                </button>
              )}
              {run.chatId && (
                <button
                  type="button"
                  onClick={() => onOpenRun(run.chatId!)}
                  className="min-h-9 py-1 press shrink-0 rounded-full px-2.5 text-sm text-white hover:bg-white/10"
                >
                  {texts.historyOpen}
                </button>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

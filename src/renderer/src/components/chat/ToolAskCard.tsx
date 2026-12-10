import type { McpChoice } from '../../../../shared/mcp'
import type { UiMessage } from '../../../../shared/types'
import { useLanguage } from '../../language'

/**
 * The card of an answer that has stopped to ask: which function of which program, with what, and
 * three answers (with Web on: switch it off, keep it, or no). The buttons are only in the computer's window; other screens just read it.
 *
 * @param props.message the answer being written
 * @returns the card, or nothing if no call is waiting
 */
export function ToolAskCard({ message }: { message: UiMessage }) {
  const words = useLanguage().testi.tools
  const ask = message.toolAsk
  if (!ask) return null
  const api = window.lume.mcp

  /**
   * Sends the choice; the answer goes on by itself.
   *
   * @param choice what the user pressed
   */
  const choose = (choice: McpChoice) => void api?.decide(ask.id, choice)

  return (
    <div className="mt-3 rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
      <p className="text-sm font-medium">
        {ask.reads === 'calendar'
          ? words.askCalendar
          : ask.reads === 'reminders'
            ? words.askReminders
            : words.ask(ask.tool, ask.server)}
      </p>
      {ask.detail && (
        <p className="mt-1 max-h-32 overflow-y-auto whitespace-pre-wrap break-words text-xs text-white/60">
          {ask.detail}
        </p>
      )}
      {ask.web && <p className="mt-1 text-xs text-amber-200">{words.webWarning}</p>}
      {api && (
        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => choose(ask.web ? 'offline' : 'once')}
            className="tono rounded-full px-3 py-1 text-xs font-medium"
          >
            {ask.web ? words.offline : words.allow}
          </button>
          <button
            type="button"
            onClick={() => choose(ask.web ? 'once' : 'always')}
            className="rounded-full bg-white/10 px-3 py-1 text-xs text-white/90"
          >
            {ask.web ? words.online : words.always}
          </button>
          <button
            type="button"
            onClick={() => choose('no')}
            className="rounded-full px-3 py-1 text-xs text-white/60 hover:bg-white/10"
          >
            {words.deny}
          </button>
        </div>
      )}
    </div>
  )
}

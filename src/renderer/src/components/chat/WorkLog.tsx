import { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import type { UiMessage } from '../../../../shared/types'
import { pagesRead, workSummary } from '../../../../shared/workSummary'
import { TESTI } from '../../../../shared/lingue'
import { ActivityLine } from './ActivityLine'
import { ThoughtTail } from './ThoughtTail'
import { Trace } from './Trace'
import { useOpenChat } from './conversation'

// The chat is still all in Italian: these texts will follow the language with the rest of the screen.
const WORK_TEXTS = TESTI.it.lavoro

/**
 * Above the answer: while working, the candle, the scrolling reasoning and the sites as they appear;
 * afterwards a single line that opens. With no reasoning and no searches it folds away
 * as soon as the text arrives.
 *
 * @param props.shown the answer, in the version being looked at
 * @param props.running true while the answer is being written
 * @returns the block, or null when there is nothing to tell
 */
export function WorkLog({ shown, running }: { shown: UiMessage; running: boolean }) {
  const chat = useOpenChat()
  // What the computer says it is doing concerns only the answer being written.
  const activity = shown.id === chat.streamingMessageId ? chat.activity : ''
  const traces = shown.traces || []
  const thinking = shown.thinking || ''
  const written = Boolean(shown.content)
  // Remembers that this block was shown while working, so it can fold with its animation
  // instead of vanishing when the answer ends.
  const [seenRunning] = useState(running)
  const pages = pagesRead(traces)
  const keeps = traces.length > 0 || Boolean(thinking)
  const open = running && (!written || keeps)
  // A reopened chat with nothing to tell takes no space at all.
  if (!keeps && !running && !seenRunning) return null
  // ! "Scrivo…" is compared as text: the computer sends it even before the first word.
  const isThinking = !written && (!activity || activity === 'Scrivo…')
  const text = isThinking ? WORK_TEXTS.pensa : activity || 'Scrivo…'
  return (
    <div className={`ritira ${open || keeps ? '' : 'ritirata'}`}>
      <div className="min-h-0 overflow-hidden">
        <div className="pb-3">
          {running ? (
            <>
              <ActivityLine
                text={text}
                phase={written ? 'writing' : isThinking ? 'thinking' : 'working'}
                messageId={shown.id}
              />
              {!written && thinking && <ThoughtTail text={thinking} />}
            </>
          ) : (
            keeps && (
              <details className="group entra">
                <summary className="flex cursor-pointer list-none items-center gap-2 text-sm leading-6 text-white/55 hover:text-white/80">
                  <ChevronRight size={14} className="shrink-0 transition group-open:rotate-90" aria-hidden="true" />
                  {workSummary(traces, Boolean(thinking), shown.ragionato, WORK_TEXTS)}
                </summary>
                <div className="mt-2 space-y-1.5">
                  {thinking && (
                    <p className="selezionabile whitespace-pre-wrap rounded-xl bg-white/[0.04] px-3 py-2 text-xs leading-5 text-white/55">
                      {thinking}
                    </p>
                  )}
                  {traces.map((trace) => (
                    <Trace key={trace.id} trace={trace} />
                  ))}
                </div>
              </details>
            )
          )}
          {pages.length > 0 && (
            <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Pagine lette">
              {pages.map((page) => (
                <li key={page.sito} className="spunta">
                  <button
                    type="button"
                    onClick={() => void window.lume.openExternal(page.url)}
                    className="rounded-full border border-white/20 px-2.5 text-xs leading-5 text-white/75 hover:bg-white/10 hover:text-white"
                  >
                    {page.sito}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}

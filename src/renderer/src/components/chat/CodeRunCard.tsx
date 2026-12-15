import { useState } from 'react'
import type { UiMessage } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { CodeBlock } from './CodeBlock'
import { useChatCommands } from './conversation'

/**
 * The card under an answer in which the model proposed a small Python program: the code, a line
 * saying what it can and cannot do, and «Run». Nothing runs until the button is pressed; after the
 * run, what came out is shown in the same card. On a phone there is no button: the program
 * only runs from the computer's window.
 *
 * @param props.message the answer carrying the proposal
 * @returns the card, or nothing if the message has no proposal
 */
export function CodeRunCard({ message }: { message: UiMessage }) {
  const words = useLanguage().testi.code
  const { onCode } = useChatCommands()
  const [problem, setProblem] = useState('')
  const [waiting, setWaiting] = useState(false)
  const card = message.codeRun
  if (!card) return null
  if (card.state === 'dropped') return <p className="mt-3 text-xs text-white/70">{words.dropped}</p>

  /**
   * Sends the choice and shows why it did not work.
   *
   * @param choice what the user pressed
   */
  async function choose(choice: 'esegui' | 'no') {
    setWaiting(true)
    setProblem(await onCode(message.id, choice))
    setWaiting(false)
  }

  const { result } = card
  const javascript = card.language === 'javascript'
  const safe = javascript ? words.safeJs : navigator.userAgent.includes('Mac') ? words.safeMac : words.safeOther
  return (
    <div className="mt-3 rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
      {card.state === 'proposed' && <p className="text-xs text-white/70">{words.cardTitle}</p>}
      <CodeBlock code={card.code} lang={javascript ? 'javascript' : 'python'} />
      {card.state === 'proposed' && (
        <>
          <p className="text-xs text-white/70">{safe}</p>
          {problem && <p className="mt-2 text-xs text-red-300">{problem}</p>}
          {window.lume.runCode && (
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                disabled={waiting}
                onClick={() => void choose('esegui')}
                className="btn btn-solid disabled:opacity-50"
              >
                {waiting ? words.running : words.run}
              </button>
              <button
                type="button"
                disabled={waiting}
                onClick={() => void choose('no')}
                className="btn btn-ghost disabled:opacity-50"
              >
                {words.no}
              </button>
            </div>
          )}
        </>
      )}
      {result && (
        <div className="mt-1 border-t border-white/10 pt-2 text-code">
          <p className="text-xs text-white/70">
            {words.output} · {words.took((result.ms / 1000).toFixed(1))}
          </p>
          <pre className="mt-1 max-h-60 overflow-auto whitespace-pre-wrap break-words">
            {result.output || words.nothing}
          </pre>
          {result.error && (
            <>
              <p className="mt-2 text-xs text-red-300">{words.errors}</p>
              <pre className="mt-1 max-h-40 overflow-auto whitespace-pre-wrap break-words text-red-300">
                {result.error}
              </pre>
            </>
          )}
          {result.timedOut && <p className="mt-2 text-xs text-amber-100/80">{words.stopped}</p>}
          {!result.timedOut && result.exitCode !== 0 && (
            <p className="mt-2 text-xs text-amber-100/80">{words.failed(result.exitCode)}</p>
          )}
        </div>
      )}
    </div>
  )
}

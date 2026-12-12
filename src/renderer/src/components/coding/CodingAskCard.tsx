import { useState } from 'react'
import type { CodingChoice } from '../../../../shared/coding'
import type { UiMessage } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { useOpenChat } from '../chat/conversation'
import { useCoding } from './codingState'
import { HoldButton } from './HoldButton'

/**
 * The card a coding answer stops on before writing, deleting or running: the compact diff or the
 * whole command with its folder, and «Apply» / «Apply and remember» / «No». On the phone «Apply» is
 * held for a second and counts for that step only; a dangerous command is never remembered.
 *
 * @param props.message the answer being written
 * @returns the card, or nothing if no step is waiting
 */
export function CodingAskCard({ message }: { message: UiMessage }) {
  const words = useLanguage().testi.coding.card
  const { conversation } = useOpenChat()
  const { run } = useCoding()
  const [problem, setProblem] = useState('')
  const ask = message.codingAsk
  if (!ask || !conversation) return null
  const window_ = Boolean(window.lume.repoFolder)
  const command = ask.kind === 'command'

  /** Sends the answer; the reply goes on by itself. @param choice what was pressed */
  const choose = async (choice: CodingChoice) =>
    setProblem(await run(() => window.lume.decidiCoding(conversation.id, ask.id, choice)))

  return (
    <div
      className={`mt-3 rounded-2xl border px-3 py-2.5 ${ask.dangerous ? 'border-red-300/40 bg-red-300/[0.06]' : 'border-white/10 bg-white/[0.04]'}`}
    >
      <p className="text-sm font-medium">
        {
          words[
            ask.kind === 'command'
              ? 'command'
              : ask.kind === 'delete'
                ? 'delete'
                : ask.kind === 'edit'
                  ? 'edit'
                  : 'write'
          ]
        }
      </p>
      <p className="text-xs text-white/60">
        {words.inFolder(ask.where)}
        {ask.path ? ` · ${ask.path}` : ''}
      </p>
      {ask.dangerous && <p className="mt-1 text-xs text-red-300">{words.dangerous}</p>}
      <pre className="mt-2 max-h-64 overflow-auto rounded-xl bg-surface px-3 py-2 text-code leading-5">
        {command ? (
          <code className="whitespace-pre-wrap break-all text-white/90">$ {ask.command}</code>
        ) : (
          (ask.diff ?? '').split('\n').map((line, index) => (
            <code
              key={index}
              className={`block whitespace-pre ${line.startsWith('+') ? 'text-emerald-400' : line.startsWith('-') ? 'text-red-300' : 'text-white/70'}`}
            >
              {line}
            </code>
          ))
        )}
      </pre>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {window_ ? (
          <button type="button" onClick={() => void choose('once')} className="btn btn-solid">
            {command ? words.run : words.apply}
          </button>
        ) : (
          <HoldButton label={words.holdToApply} onDone={() => void choose('once')} />
        )}
        {window_ && !ask.dangerous && (
          <button type="button" onClick={() => void choose('remember')} className="btn btn-outline">
            {command ? words.runRemember : words.applyRemember}
          </button>
        )}
        <button type="button" onClick={() => void choose('no')} className="btn btn-ghost">
          {words.no}
        </button>
      </div>
      {!window_ && <p className="mt-1.5 text-xs text-white/60">{words.phoneOnce}</p>}
      {problem && <p className="mt-1.5 text-xs text-red-300">{problem}</p>}
    </div>
  )
}

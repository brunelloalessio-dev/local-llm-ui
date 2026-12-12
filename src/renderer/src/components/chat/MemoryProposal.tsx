import { useAnswer } from './answerView'

/**
 * The notes the model proposes to keep, under the latest version of an answer.
 *
 * @returns the proposal, or nothing
 */
export function MemoryProposal() {
  const { canRetry, latest, message, commands, labels } = useAnswer()
  if (!canRetry || !latest || message.memoria?.stato !== 'proposta') return null
  const { change = [], remove = [], righe } = message.memoria
  const edits = change.length > 0 || remove.length > 0
  return (
    <div className="mt-3 rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
      <p className="text-xs text-white/50">{edits ? labels.changeNote : labels.keepNote}</p>
      <ul className="mt-1 space-y-1 text-sm text-white/70">
        {righe.map((line) => (
          <li key={`add-${line}`}>
            {edits && <span className="text-white/50">{labels.noteAdd}: </span>}
            {line}
          </li>
        ))}
        {change.map(({ from, to }) => (
          <li key={`change-${from}`}>
            <span className="text-white/50">{labels.noteChange}: </span>
            <span className="line-through decoration-white/30">{from}</span> → {to}
          </li>
        ))}
        {remove.map((line) => (
          <li key={`remove-${line}`}>
            <span className="text-white/50">{labels.noteRemove}: </span>
            <span className="line-through decoration-white/30">{line}</span>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex gap-2">
        <button type="button" onClick={() => commands.onMemory(true)} className="btn btn-solid">
          {labels.keep}
        </button>
        <button type="button" onClick={() => commands.onMemory(false)} className="btn btn-ghost">
          {labels.no}
        </button>
      </div>
    </div>
  )
}

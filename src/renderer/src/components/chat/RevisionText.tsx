import { useMemo } from 'react'
import { diffParts, type RevisionDecision, type RevisionOnMessage } from '../../../../shared/revision'
import { useLanguage } from '../../language'

/**
 * The text of a revision with its changes in place. A change on hold shows what goes out (struck
 * through) and what comes in (underlined) with buttons to accept or reject it; a decided one shows
 * only the text that stays and a button to put it back on hold.
 *
 * @param props.revision the revision
 * @param props.onDecide called with the number of the change and what was decided
 * @returns the text
 */
export function RevisionText({
  revision,
  onDecide
}: {
  revision: RevisionOnMessage
  onDecide: (index: number, decision: RevisionDecision) => void
}) {
  const words = useLanguage().testi.revision
  const parts = useMemo(() => diffParts(revision.original, revision.revised), [revision.original, revision.revised])
  return (
    <p className="whitespace-pre-wrap break-words text-ui leading-7 text-white/90">
      {parts.map((part, at) => {
        if (part.kind === 'same') return <span key={at}>{part.text}</span>
        const decision = revision.decisions[part.index] ?? 'pending'
        return (
          <span key={at} className="rounded-md bg-white/[0.04] px-0.5">
            {decision !== 'accepted' && (
              <span className={decision === 'pending' ? 'text-red-300 line-through' : ''}>{part.del}</span>
            )}
            {decision !== 'rejected' && (
              <span className={decision === 'pending' ? 'text-emerald-400 underline' : 'text-emerald-400'}>
                {part.ins}
              </span>
            )}
            <span className="ml-1 inline-flex gap-0.5 align-middle">
              {decision === 'pending' ? (
                <>
                  <button
                    type="button"
                    aria-label={words.accept}
                    title={words.accept}
                    onClick={() => onDecide(part.index, 'accepted')}
                    className="rounded-md px-1.5 text-xs text-emerald-400 hover:bg-white/10"
                  >
                    ✓
                  </button>
                  <button
                    type="button"
                    aria-label={words.reject}
                    title={words.reject}
                    onClick={() => onDecide(part.index, 'rejected')}
                    className="rounded-md px-1.5 text-xs text-red-300 hover:bg-white/10"
                  >
                    ✗
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  aria-label={words.reset}
                  title={words.reset}
                  onClick={() => onDecide(part.index, 'pending')}
                  className="rounded-md px-1.5 text-xs text-white/50 hover:bg-white/10"
                >
                  ↺
                </button>
              )}
            </span>
          </span>
        )
      })}
    </p>
  )
}

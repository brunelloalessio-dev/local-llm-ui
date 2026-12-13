import { GitCommitHorizontal } from 'lucide-react'
import { useLanguage } from '../../language'
import { useCoding } from './codingState'

/**
 * The pill of a coding chat that switches the automatic commit on and off. Only the computer's window
 * has it: the phone cannot make the computer commit.
 *
 * @param props.conversationId the coding chat
 * @param props.on whether the automatic commit is on
 * @param props.onProblem shows why it did not change, or clears it
 * @returns the pill
 */
export function CommitToggle({
  conversationId,
  on,
  onProblem
}: {
  conversationId: string
  on: boolean
  onProblem: (text: string) => void
}) {
  const words = useLanguage().testi.coding.header
  const { run } = useCoding()
  return (
    <button
      type="button"
      aria-pressed={on}
      title={words.commitNote}
      onClick={async () =>
        onProblem(
          await run(() =>
            window.lume.patchConversation(conversationId, { codingCommit: !on }).then((state) => ({ ok: true, state }))
          )
        )
      }
      className={`press app-no-drag flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs ${on ? 'border-accent/40 bg-accent/20 text-white' : 'border-white/20 text-white/60 hover:text-white'}`}
    >
      <GitCommitHorizontal size={13} aria-hidden="true" />
      {words.commit}
    </button>
  )
}

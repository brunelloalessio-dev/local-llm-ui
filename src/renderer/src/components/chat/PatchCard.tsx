import { useState } from 'react'
import { patchCounts, type PatchFile } from '../../../../shared/patch'
import type { UiMessage } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { PatchSheet } from './PatchSheet'
import { useChatCommands } from './conversation'

/**
 * The card under an answer in which the model proposed changes to files: the list of files with
 * the lines added and removed, «View» for the detail, «Apply» to write. Nothing is written until
 * «Apply» is pressed; once applied it offers «Undo». On a phone there are no buttons: the files are
 * only written from the computer's window.
 *
 * @param props.message the answer carrying the proposal
 * @returns the card, or nothing if the message has no proposal
 */
export function PatchCard({ message }: { message: UiMessage }) {
  const words = useLanguage().testi.patch
  const { onPatch } = useChatCommands()
  const [problem, setProblem] = useState('')
  const [waiting, setWaiting] = useState(false)
  const [open, setOpen] = useState<PatchFile | null>(null)
  const card = message.patch
  if (!card) return null
  if (card.state === 'dropped') return <p className="mt-3 text-xs text-white/50">{words.dropped}</p>
  if (card.state === 'undone') return <p className="mt-3 text-xs text-white/50">{words.undone}</p>

  /**
   * Sends the choice and shows why it did not work.
   *
   * @param choice what the user pressed
   */
  async function choose(choice: 'applica' | 'annulla' | 'no') {
    setWaiting(true)
    setProblem(await onPatch(message.id, choice))
    setWaiting(false)
  }

  const applied = card.state === 'applied'
  const canAct = Boolean(window.lume.decidePatch)
  return (
    <div className="mt-3 rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
      <p className="text-xs text-white/50">{applied ? words.applied : words.cardTitle(card.files.length)}</p>
      <ul className="mt-2 flex flex-col gap-1">
        {card.files.map((file) => {
          const { added, removed } = patchCounts(file.edits)
          return (
            <li key={file.path} className="flex items-center gap-2 text-sm">
              <span className="min-w-0 flex-1 truncate" title={file.path}>
                {file.name}
              </span>
              <span className="text-xs tabular-nums text-white/60">{words.counts(added, removed)}</span>
              <button type="button" onClick={() => setOpen(file)} className="btn btn-ghost">
                {words.see}
              </button>
            </li>
          )
        })}
      </ul>
      {problem && <p className="mt-2 text-xs text-red-300">{problem}</p>}
      {canAct && (
        <div className="mt-2 flex gap-2">
          {applied ? (
            card.backup && (
              <button
                type="button"
                disabled={waiting}
                onClick={() => void choose('annulla')}
                className="btn btn-outline disabled:opacity-50"
              >
                {words.undo}
              </button>
            )
          ) : (
            <>
              <button
                type="button"
                disabled={waiting}
                onClick={() => void choose('applica')}
                className="btn btn-solid disabled:opacity-50"
              >
                {card.files.length > 1 ? words.applyAll : words.apply}
              </button>
              <button
                type="button"
                disabled={waiting}
                onClick={() => void choose('no')}
                className="btn btn-ghost disabled:opacity-50"
              >
                {words.no}
              </button>
            </>
          )}
        </div>
      )}
      {open && <PatchSheet file={open} onClose={() => setOpen(null)} />}
    </div>
  )
}

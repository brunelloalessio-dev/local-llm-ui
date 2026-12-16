import { useState } from 'react'
import type { RepoInstructions } from '../../../../shared/coding'
import { useLanguage } from '../../language'
import { CloseSheetContext } from '../common/closeSheet'
import { Sheet } from '../common/Sheet'

/**
 * The sheet that shows a repository's own instructions (`AGENTS.md` and the like) right after it is
 * added, and asks whether they become its notes. Until the yes the text is only shown, never given
 * to the model. Only in the computer's window.
 *
 * @param props.repoId the repository just added
 * @param props.found the file and the text that would become the notes
 * @param props.onClose closes the sheet, with or without the yes
 * @returns the sheet
 */
export function RepoInstructionsSheet({
  repoId,
  found,
  onClose
}: {
  repoId: string
  found: RepoInstructions
  onClose: () => void
}) {
  const words = useLanguage().testi.coding.repoInstructions
  const [problem, setProblem] = useState('')

  /** Makes the file the notes; the computer reads it again, so what is saved is what is on disk. */
  async function use() {
    if (await window.lume.repoFolder?.useInstructions(repoId)) onClose()
    else setProblem(words.failed)
  }

  return (
    <CloseSheetContext.Provider value={onClose}>
      <Sheet title={words.title}>
        <p className="text-sm text-white">{words.found(found.file)}</p>
        <pre
          tabIndex={0}
          className="mt-3 max-h-64 overflow-y-auto whitespace-pre-wrap break-words rounded-xl border border-white/10 bg-surface p-3 font-mono text-code text-white"
        >
          {found.text}
        </pre>
        {found.cut && <p className="mt-2 text-xs text-white/70">{words.cut}</p>}
        {problem && <p className="mt-2 text-sm text-red-300">{problem}</p>}
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn btn-ghost">
            {words.later}
          </button>
          <button type="button" onClick={() => void use()} className="btn btn-solid">
            {words.use}
          </button>
        </div>
      </Sheet>
    </CloseSheetContext.Provider>
  )
}

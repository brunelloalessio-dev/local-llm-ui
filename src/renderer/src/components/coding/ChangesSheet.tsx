import { useEffect, useState } from 'react'
import type { CodingChange } from '../../../../shared/codingRewind'
import { useLanguage } from '../../language'
import { CloseSheetContext } from '../common/closeSheet'
import { Sheet } from '../common/Sheet'
import { ChangeRow } from './ChangeRow'
import { useCoding } from './codingState'

/**
 * Every file the chat changed, each with its diff from before the chat and «Undo».
 *
 * @param props.conversationId the coding chat
 * @param props.onClose closes the sheet
 * @returns the sheet
 */
export function ChangesSheet({ conversationId, onClose }: { conversationId: string; onClose: () => void }) {
  const words = useLanguage().testi.coding.changes
  const { run } = useCoding()
  const [files, setFiles] = useState<CodingChange[] | null>(null)
  const [problem, setProblem] = useState('')
  const [round, setRound] = useState(0)
  useEffect(() => {
    let live = true
    window.lume.modificheCoding(conversationId).then(
      (result) => {
        if (!live) return
        if (result.error) setProblem(result.error)
        else setFiles(result.files)
      },
      (error: unknown) => live && setProblem(error instanceof Error ? error.message : String(error))
    )
    return () => {
      live = false
    }
  }, [conversationId, round])

  /** Puts one file back, then reads them all again. */
  async function undo(path: string) {
    setProblem('')
    setProblem(await run(() => window.lume.annullaFileCoding(conversationId, path)))
    setRound((count) => count + 1)
  }

  return (
    <CloseSheetContext.Provider value={onClose}>
      <Sheet title={words.title}>
        {!files && !problem && <p className="text-sm text-white/70">{words.loading}</p>}
        {files?.length === 0 && <p className="text-sm text-white/70">{words.empty}</p>}
        <ul className="space-y-2">
          {files?.map((change) => (
            <ChangeRow key={change.path} change={change} onUndo={() => void undo(change.path)} />
          ))}
        </ul>
        {problem && <p className="mt-2 text-xs text-red-300">{problem}</p>}
      </Sheet>
    </CloseSheetContext.Provider>
  )
}

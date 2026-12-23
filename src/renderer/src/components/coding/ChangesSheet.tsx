import { useEffect, useState } from 'react'
import type { CodingChange } from '../../../../shared/codingRewind'
import { useLanguage } from '../../language'
import { CloseSheetContext } from '../common/closeSheet'
import { Sheet } from '../common/Sheet'
import { ChangeRow } from './ChangeRow'
import { useCoding } from './codingState'
import { DoubtNote } from './DoubtNote'
import { DoubtsContext, useDoubts } from './doubts'
import { ReadAgain } from './ReadAgain'
import { useMessageBox, useOpenChat } from '../chat/conversation'
import { lineOfRow, type DiffDoubt } from '../../../../shared/diffReview'

/**
 * Every file the chat changed, each with its diff from before the chat and «Undo», and the doubts of the model under
 * the lines they speak of.
 *
 * @param props.conversationId the coding chat
 * @param props.onClose closes the sheet
 * @returns the sheet
 */
export function ChangesSheet({ conversationId, onClose }: { conversationId: string; onClose: () => void }) {
  const { testi } = useLanguage()
  const words = testi.coding.changes
  const { busy } = useOpenChat()
  const { onSend } = useMessageBox()
  const { run } = useCoding()
  const [files, setFiles] = useState<CodingChange[] | null>(null)
  const [problem, setProblem] = useState('')
  const [round, setRound] = useState(0)
  const state = useDoubts(conversationId, files ?? [])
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

  /** What goes under a row of a file. */
  const noteUnder = (own: DiffDoubt[]) => (row: string) => {
    const doubt = own.find((one) => one.row === row)
    if (!doubt) return null
    const { number, code } = lineOfRow(row)
    return (
      <DoubtNote
        doubt={doubt}
        onDrop={() => state.drop(doubt)}
        onFix={() => {
          if (busy) return
          state.drop(doubt)
          onClose()
          onSend(testi.coding.review.request(doubt.path, number, code, doubt.text))
        }}
      />
    )
  }

  return (
    <CloseSheetContext.Provider value={onClose}>
      <Sheet title={words.title}>
        {!files && !problem && <p className="text-sm text-white/70">{words.loading}</p>}
        {files?.length === 0 && <p className="text-sm text-white/70">{words.empty}</p>}
        {files && files.length > 0 && <ReadAgain state={state} />}
        <ul className="space-y-2">
          {files?.map((change) => {
            const own = state.doubts.filter((doubt) => doubt.path === change.path)
            return (
              <DoubtsContext.Provider key={change.path} value={own.length ? { under: noteUnder(own) } : null}>
                {/* A file with a doubt opens by itself: the key makes it a new row when the first one arrives. */}
                <ChangeRow
                  key={own.length ? 'doubts' : 'plain'}
                  change={change}
                  onUndo={() => void undo(change.path)}
                />
              </DoubtsContext.Provider>
            )
          })}
        </ul>
        {problem && <p className="mt-2 text-xs text-red-300">{problem}</p>}
      </Sheet>
    </CloseSheetContext.Provider>
  )
}

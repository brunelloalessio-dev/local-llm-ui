import { useContext } from 'react'
import { LeaveSheetContext } from '../common/leaveSheet'
import { useLanguage } from '../../language'
import { useReadyFrame } from '../../app/appFrame'

/**
 * The top of the panel for a question asked on the side: its name, «Keep» and «Close».
 *
 * @returns the row
 */
export function SideHead() {
  const { side } = useReadyFrame()
  const words = useLanguage().testi.chat.sidePanel
  // In the sheet from the bottom it slides away; the panel beside the chat closes at once.
  const leave = useContext(LeaveSheetContext)
  return (
    <div className="flex items-center gap-2 px-4 py-3">
      <h2 className="min-w-0 flex-1 truncate text-sm font-semibold">{words.title}</h2>
      {side.canKeep && (
        <button type="button" onClick={side.keep} disabled={side.answering} className="btn btn-outline">
          {words.keep}
        </button>
      )}
      <button type="button" onClick={leave ?? side.close} className="btn btn-ghost">
        {words.close}
      </button>
    </div>
  )
}

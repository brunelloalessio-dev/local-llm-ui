import { FolderOpen } from 'lucide-react'
import { useAutomationSheetState } from './automationSheet'

/**
 * The folder the automation reads at every run: choose it, see it, remove it.
 * Choosing is only possible in the computer's window: another device can see the folder, not change it.
 *
 * @returns the field, or nothing on a device that has no folder to show and cannot choose one
 */
export function AutomationFolder() {
  const { draft, texts, update } = useAutomationSheetState()
  const pick = window.lume.pickWatchedFolder
  if (!draft || (!pick && !draft.folder)) return null
  return (
    <div className="block">
      <span className="mb-1 block text-xs text-white/50">{texts.folder}</span>
      <div className="flex items-center gap-2">
        {draft.folder && <span className="min-w-0 flex-1 truncate text-white/80">{draft.folder}</span>}
        {pick && (
          <button
            type="button"
            onClick={() => void pick().then((path) => path && update('folder', path))}
            className="flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 text-white/80 hover:bg-white/15"
          >
            <FolderOpen size={14} aria-hidden="true" />
            {texts.folderPick}
          </button>
        )}
        {pick && draft.folder && (
          <button type="button" onClick={() => update('folder', '')} className="text-white/60 hover:text-white">
            {texts.folderRemove}
          </button>
        )}
      </div>
      <p className="mt-1 text-xs leading-5 text-white/40">{texts.folderHelp}</p>
    </div>
  )
}

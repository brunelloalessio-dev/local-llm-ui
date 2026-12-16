import { useEffect, useState } from 'react'
import type { RepoInstructions, RepoView } from '../../../../shared/coding'
import { REPO_CHECK_MAX, REPO_NOTES_MAX } from '../../../../shared/limits'
import { useLanguage } from '../../language'
import { CloseSheetContext } from '../common/closeSheet'
import { Sheet } from '../common/Sheet'

/**
 * The sheet of «Notes and check…»: the notes every coding chat on the repository reads, and the command
 * that checks an applied change. Only in the computer's window.
 *
 * @param props.repo the repository
 * @param props.onClose closes the sheet
 * @returns the sheet
 */
export function RepoSettingsSheet({ repo, onClose }: { repo: RepoView; onClose: () => void }) {
  const texts = useLanguage().testi.coding
  const words = texts.repoSettings
  const [notes, setNotes] = useState('')
  const [check, setCheck] = useState('')
  const [problem, setProblem] = useState('')
  const [found, setFound] = useState<RepoInstructions | null>(null)
  useEffect(() => {
    void window.lume.repoFolder?.settings(repo.id).then((saved) => {
      if (!saved) return
      setNotes(saved.notes)
      setCheck(saved.check)
    })
    void window.lume.repoFolder?.instructions(repo.id).then(setFound)
  }, [repo.id])

  /** Saves both, and closes on success. */
  async function save() {
    const ok = await window.lume.repoFolder?.saveSettings(repo.id, notes, check)
    if (ok) onClose()
    else setProblem(words.failed)
  }

  return (
    <CloseSheetContext.Provider value={onClose}>
      <Sheet title={words.title} subtitle={repo.name}>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            void save()
          }}
        >
          <label className="block text-sm text-white">
            {words.notes}
            <textarea
              autoFocus
              rows={6}
              value={notes}
              maxLength={REPO_NOTES_MAX}
              onChange={(event) => setNotes(event.target.value)}
              className="field mt-1 resize-y text-white"
            />
            <span className="mt-1 block text-xs leading-5 text-white/70">{words.notesHelp}</span>
          </label>
          {found && (
            // * It only fills the field: the notes change with «Save», after the person has read them.
            <button type="button" onClick={() => setNotes(found.text)} className="btn btn-outline">
              {texts.repoInstructions.take(found.file)}
            </button>
          )}
          <label className="block text-sm text-white">
            {words.check}
            <input
              value={check}
              maxLength={REPO_CHECK_MAX}
              onChange={(event) => setCheck(event.target.value)}
              spellCheck={false}
              autoCapitalize="off"
              placeholder="npx tsc --noEmit"
              className="field mt-1 font-mono text-white"
            />
            <span className="mt-1 block text-xs leading-5 text-white/70">{words.checkHelp}</span>
          </label>
          {problem && <p className="text-sm text-red-300">{problem}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={onClose} className="btn btn-ghost">
              {words.cancel}
            </button>
            <button type="submit" className="btn btn-solid">
              {words.save}
            </button>
          </div>
        </form>
      </Sheet>
    </CloseSheetContext.Provider>
  )
}

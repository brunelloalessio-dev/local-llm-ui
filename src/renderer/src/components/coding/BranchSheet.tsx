import { useState } from 'react'
import { validBranch, worktreeFolder, type RepoView } from '../../../../shared/coding'
import { useLanguage } from '../../language'
import { ChoiceNameContext } from '../common/choiceName'
import { CloseSheetContext } from '../common/closeSheet'
import { Select } from '../common/Select'
import { Sheet } from '../common/Sheet'
import { useCoding } from './codingState'

/**
 * The small sheet of «New branch…» and «New worktree…»: the name of the new branch and, for a
 * worktree, the branch it starts from and the folder that will be made next to the repository.
 *
 * @param props.repo the repository it acts on
 * @param props.kind a branch here, or a worktree beside it
 * @param props.onClose closes the sheet
 * @returns the sheet
 */
export function BranchSheet({
  repo,
  kind,
  onClose
}: {
  repo: RepoView
  kind: 'branch' | 'worktree'
  onClose: () => void
}) {
  const words = useLanguage().testi.coding
  const { run } = useCoding()
  const [from, setFrom] = useState(repo.branch || repo.branches[0] || '')
  const [name, setName] = useState('')
  const [problem, setProblem] = useState('')
  const [working, setWorking] = useState(false)
  const clean = name.trim()

  /** Makes the branch or the worktree, and closes on success. */
  async function create() {
    if (!validBranch(clean)) {
      setProblem(words.header.badName)
      return
    }
    setWorking(true)
    const error = await run(() =>
      kind === 'branch' ? window.lume.nuovoRamo(repo.id, clean) : window.lume.creaWorktree(repo.id, from, clean)
    )
    setWorking(false)
    if (error) setProblem(error)
    else onClose()
  }

  return (
    <CloseSheetContext.Provider value={onClose}>
      <Sheet
        title={kind === 'branch' ? words.header.newBranch.replace('…', '') : words.worktree.title}
        subtitle={repo.name}
      >
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault()
            void create()
          }}
        >
          {kind === 'worktree' && (
            <label className="block text-sm text-white/70">
              {words.worktree.from}
              <div className="mt-1">
                <ChoiceNameContext.Provider value={{ label: words.worktree.from, wide: true }}>
                  <Select value={from} options={repo.branches.map((branch) => [branch, branch])} onChange={setFrom} />
                </ChoiceNameContext.Provider>
              </div>
            </label>
          )}
          <label className="block text-sm text-white/70">
            {kind === 'branch' ? words.header.branchName : words.worktree.branch}
            <input
              autoFocus
              value={name}
              onChange={(event) => {
                setName(event.target.value)
                setProblem('')
              }}
              spellCheck={false}
              autoCapitalize="off"
              className="field mt-1 font-mono text-white"
            />
          </label>
          {kind === 'worktree' && clean && (
            <p className="text-xs text-white/60">{words.worktree.folder(`../${worktreeFolder(repo.name, clean)}`)}</p>
          )}
          {problem && <p className="text-sm text-red-300">{problem}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={onClose} className="btn btn-ghost">
              {words.header.cancel}
            </button>
            <button type="submit" disabled={!clean || working} className="btn btn-solid">
              {words.header.create}
            </button>
          </div>
        </form>
      </Sheet>
    </CloseSheetContext.Provider>
  )
}

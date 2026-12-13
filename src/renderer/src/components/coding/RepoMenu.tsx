import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { useState } from 'react'
import { MoreHorizontal, NotebookPen, Trash2, X } from 'lucide-react'
import type { RepoView } from '../../../../shared/coding'
import { useLanguage } from '../../language'
import { DOTS_BUTTON, MENU, MENU_ITEM } from '../sidebar/menuStyles'
import { useCoding } from './codingState'
import { refreshRepos } from './repoStore'
import { RepoSettingsSheet } from './RepoSettingsSheet'
import { Hint } from '../common/Hint'

/**
 * The three dots of a repository: its notes and check command, or forget it (only in the window); or
 * remove a worktree.
 *
 * @param props.repo the repository or worktree
 * @param props.onProblem shows why removing did not work, or clears it
 * @returns the button and its menu, or nothing on the phone for a repository
 */
export function RepoMenu({ repo, onProblem }: { repo: RepoView; onProblem: (text: string) => void }) {
  const { testi } = useLanguage()
  const words = testi.coding.sidebar
  const actions = testi.barra.azioni
  const { run } = useCoding()
  const picker = window.lume.repoFolder
  const [editing, setEditing] = useState(false)
  if (!repo.worktreeOf && !picker) return null

  /** Takes the worktree away, after a yes: its folder goes, the branch stays. */
  async function removeWorktree() {
    if (!window.confirm(words.removeWorktreeConfirm)) return
    onProblem(await run(() => window.lume.rimuoviWorktree(repo.id)))
  }

  /** Forgets the repository on this computer: nothing on disk is touched. */
  async function forget() {
    await picker?.forget(repo.id)
    void refreshRepos()
  }

  return (
    <>
      <DropdownMenu.Root>
        <Hint text={actions}>
          <DropdownMenu.Trigger asChild>
            <button type="button" aria-label={repo.name} className={`mr-1 ${DOTS_BUTTON}`}>
              <MoreHorizontal size={16} />
            </button>
          </DropdownMenu.Trigger>
        </Hint>
        <DropdownMenu.Portal>
          <DropdownMenu.Content align="end" sideOffset={4} className={MENU}>
            {repo.worktreeOf ? (
              <DropdownMenu.Item className={MENU_ITEM} onSelect={() => void removeWorktree()}>
                <Trash2 size={14} />
                {words.removeWorktree}
              </DropdownMenu.Item>
            ) : (
              <>
                <DropdownMenu.Item className={MENU_ITEM} onSelect={() => setEditing(true)}>
                  <NotebookPen size={14} />
                  {words.settings}
                </DropdownMenu.Item>
                <DropdownMenu.Item className={MENU_ITEM} onSelect={() => void forget()}>
                  <X size={14} />
                  {words.forget}
                </DropdownMenu.Item>
              </>
            )}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
      {editing && <RepoSettingsSheet repo={repo} onClose={() => setEditing(false)} />}
    </>
  )
}

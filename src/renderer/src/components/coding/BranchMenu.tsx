import { useState } from 'react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { Check, ChevronDown, FolderPlus, GitBranchPlus } from 'lucide-react'
import type { RepoView } from '../../../../shared/coding'
import { useLanguage } from '../../language'
import { MENU_ITEM } from '../sidebar/menuStyles'
import { BranchSheet } from './BranchSheet'
import { useCoding } from './codingState'

/**
 * The pill `⎇ branch · n changes ▾` of a coding chat. Its menu lists the branches (a tick on the
 * current one), then «New branch…» and «New worktree…», which open a small sheet.
 *
 * @param props.repo the repository of the chat
 * @param props.onProblem shows why a step did not happen, or clears it
 * @returns the pill, its menu and the sheet when open
 */
export function BranchMenu({ repo, onProblem }: { repo: RepoView; onProblem: (text: string) => void }) {
  const words = useLanguage().testi.coding.header
  const { run } = useCoding()
  const [sheet, setSheet] = useState<'branch' | 'worktree' | null>(null)
  const changes = repo.changes > 0 ? words.changes(repo.changes) : words.clean

  /** Moves to another branch: the computer refuses with changes not saved. */
  const switchTo = async (branch: string) => onProblem(await run(() => window.lume.cambiaRamo(repo.id, branch)))

  return (
    <>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <button
            type="button"
            className="min-h-9 py-1 app-no-drag press flex min-w-0 items-center gap-1 rounded-full border border-white/20 px-3 text-sm text-white hover:bg-white/10"
          >
            <span className="truncate font-mono">⎇ {repo.branch || '—'}</span>
            <span className={repo.changes > 0 ? 'shrink-0 text-amber-100/80' : 'shrink-0 text-white/70'}>
              · {changes}
            </span>
            <ChevronDown size={13} aria-hidden="true" className="shrink-0 text-white" />
          </button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="start"
            sideOffset={6}
            className="z-30 max-h-[min(360px,var(--radix-dropdown-menu-content-available-height))] w-60 overflow-y-auto rounded-xl border border-white/10 bg-overlay p-1 text-sm shadow-xl"
          >
            <DropdownMenu.Label className="px-2.5 py-1 text-micro uppercase tracking-wide text-white/70">
              {words.branches}
            </DropdownMenu.Label>
            {repo.branches.map((branch) => (
              <DropdownMenu.Item
                key={branch}
                className={MENU_ITEM}
                onSelect={() => branch !== repo.branch && void switchTo(branch)}
              >
                <Check size={14} className={branch === repo.branch ? 'shrink-0' : 'shrink-0 opacity-0'} />
                <span className="truncate font-mono">{branch}</span>
              </DropdownMenu.Item>
            ))}
            <DropdownMenu.Separator className="my-1 h-px bg-white/10" />
            <DropdownMenu.Item className={MENU_ITEM} onSelect={() => setSheet('branch')}>
              <GitBranchPlus size={14} />
              {words.newBranch}
            </DropdownMenu.Item>
            <DropdownMenu.Item className={MENU_ITEM} onSelect={() => setSheet('worktree')}>
              <FolderPlus size={14} />
              {words.newWorktree}
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
      {sheet && <BranchSheet repo={repo} kind={sheet} onClose={() => setSheet(null)} />}
    </>
  )
}

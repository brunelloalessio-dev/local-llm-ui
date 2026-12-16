import { useState } from 'react'
import { Plus } from 'lucide-react'
import type { RepoInstructions } from '../../../../shared/coding'
import { useLanguage } from '../../language'
import { useChatList } from '../sidebar/sidebarState'
import { codingSteps, refreshRepos, useRepos } from './repoStore'
import { RepoInstructionsSheet } from './RepoInstructionsSheet'
import { RepoRow } from './RepoRow'

/**
 * The Coding half of the sidebar: each repository with its chats and worktrees, and at the bottom
 * «Add repo», which only the computer's window has (it opens the folder dialog).
 * No props: it reads the chats of the sidebar and the repositories.
 *
 * @returns the list
 */
export function RepoList() {
  const words = useLanguage().testi.coding.sidebar
  const { conversations } = useChatList()
  const repos = useRepos(codingSteps(conversations))
  const [problem, setProblem] = useState('')
  const [offer, setOffer] = useState<{ repoId: string; found: RepoInstructions } | null>(null)
  const picker = window.lume.repoFolder
  const roots = (repos ?? []).filter((repo) => !repo.worktreeOf)

  /** Opens the folder dialog, adds what was picked and, if it has instructions and no notes yet, offers them. */
  async function add() {
    if (!picker) return
    const result = await picker.add()
    setProblem(result.ok ? '' : result.error || '')
    if (!result.ok || !result.id) return
    void refreshRepos()
    const [found, saved] = await Promise.all([picker.instructions(result.id), picker.settings(result.id)])
    if (found && !saved?.notes) setOffer({ repoId: result.id, found })
  }

  return (
    <nav className="flex-1 space-y-1 overflow-y-auto px-2 pb-3" aria-label={words.coding}>
      {repos && roots.length === 0 && (
        <p className="px-2.5 py-2 text-sm text-white/70">{picker ? words.noRepos : words.noReposPhone}</p>
      )}
      <ul className="space-y-1">
        {roots.map((repo) => (
          <RepoRow key={repo.id} repo={repo} worktrees={(repos ?? []).filter((item) => item.worktreeOf === repo.id)} />
        ))}
      </ul>
      {picker && (
        <button
          type="button"
          onClick={() => void add()}
          className="press mt-2 flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-sm text-white hover:bg-white/10"
        >
          <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
          {words.addRepo}
        </button>
      )}
      {problem && <p className="px-2.5 text-xs text-red-300">{problem}</p>}
      {offer && <RepoInstructionsSheet repoId={offer.repoId} found={offer.found} onClose={() => setOffer(null)} />}
    </nav>
  )
}

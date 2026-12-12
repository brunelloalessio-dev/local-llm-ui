import { useState } from 'react'
import { ChevronRight, FolderGit2, GitBranch, Plus } from 'lucide-react'
import type { RepoView } from '../../../../shared/coding'
import { useLanguage } from '../../language'
import { ChatRow } from '../sidebar/ChatRow'
import { useChatList } from '../sidebar/sidebarState'
import { useCoding } from './codingState'
import { RepoMenu } from './RepoMenu'

/**
 * One repository of the Coding list: name and branch; open, its chats, «New chat» and its worktrees,
 * each shown the same way one step in. The three dots forget it (window only) or remove a worktree.
 *
 * @param props.repo the repository, with branch and changes
 * @param props.worktrees the worktrees made from it, empty for a worktree itself
 * @returns the list item
 */
export function RepoRow({ repo, worktrees }: { repo: RepoView; worktrees: RepoView[] }) {
  const words = useLanguage().testi.coding
  const { conversations, activeId } = useChatList()
  const { onNewChat } = useCoding()
  const chats = conversations.filter((chat) => chat.repoId === repo.id).sort((a, b) => b.updatedAt - a.updatedAt)
  const [open, setOpen] = useState(() => chats.length === 0 || chats.some((chat) => chat.id === activeId))
  const [problem, setProblem] = useState('')

  return (
    <li>
      <div className="group flex items-center rounded-lg text-white/90 hover:bg-white/[0.06]">
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          className="flex min-w-0 flex-1 items-center gap-2 px-2 py-2 text-left text-base md:py-1.5 md:text-sm"
        >
          <ChevronRight
            size={14}
            aria-hidden="true"
            className={`shrink-0 text-white/50 transition-transform duration-150 ${open ? 'rotate-90' : ''}`}
          />
          {repo.worktreeOf ? (
            <GitBranch size={15} strokeWidth={1.75} aria-hidden="true" className="shrink-0 text-white/60" />
          ) : (
            <FolderGit2 size={15} strokeWidth={1.75} aria-hidden="true" className="shrink-0 text-white/60" />
          )}
          <span className="min-w-0 flex-1 truncate">
            {repo.name}
            {repo.worktreeOf && <span className="ml-1 text-micro text-white/50">{words.sidebar.worktree}</span>}
          </span>
          <span className="max-w-[45%] shrink-0 truncate text-xs text-white/50">
            {repo.missing ? words.sidebar.missing : `⎇ ${repo.branch}`}
          </span>
        </button>
        <RepoMenu repo={repo} onProblem={setProblem} />
      </div>
      {problem && <p className="px-3 text-xs text-red-300">{problem}</p>}
      {open && (
        <ul className="ml-3 space-y-0.5 border-l border-white/10 pl-2">
          {chats.map((chat) => (
            <ChatRow key={chat.id} conversation={chat} />
          ))}
          {!repo.missing && (
            <li>
              <button
                type="button"
                onClick={() => onNewChat(repo.id)}
                className="press flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-base text-white/60 hover:bg-white/[0.06] hover:text-white md:py-1.5 md:text-sm"
              >
                <Plus size={14} aria-hidden="true" />
                {words.sidebar.newChat}
              </button>
            </li>
          )}
          {worktrees.map((tree) => (
            <RepoRow key={tree.id} repo={tree} worktrees={[]} />
          ))}
        </ul>
      )}
    </li>
  )
}

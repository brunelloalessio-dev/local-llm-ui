import { useState } from 'react'
import { useLanguage } from '../../language'
import { useOpenChat } from '../chat/conversation'
import { BranchMenu } from './BranchMenu'
import { ChangesButton } from './ChangesButton'
import { CodingActions } from './CodingActions'
import { CommitToggle } from './CommitToggle'
import { SaveWorkButton } from './SaveWorkButton'
import { LevelSwitch } from './LevelSwitch'
import { useRepos } from './repoStore'

/**
 * The header of a coding chat: the branch pill, the permission switch and the record of actions.
 * Nothing for an ordinary chat. No props: it reads the open chat and the repositories.
 *
 * @returns the bar, or nothing
 */
export function CodingBar() {
  const { conversation } = useOpenChat()
  const words = useLanguage().testi.coding
  const [problem, setProblem] = useState('')
  const repos = useRepos(conversation?.codingLog?.length ?? 0)
  if (!conversation?.repoId) return null
  const repo = repos?.find((item) => item.id === conversation.repoId)
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      {repo ? (
        <BranchMenu repo={repo} onProblem={setProblem} />
      ) : (
        repos && <span className="text-xs text-white/70">{words.errors.noRepo}</span>
      )}
      <LevelSwitch conversationId={conversation.id} level={conversation.codingLevel ?? 'ask'} onProblem={setProblem} />
      {window.lume.kind !== 'remote' && (
        <CommitToggle conversationId={conversation.id} on={conversation.codingCommit ?? false} onProblem={setProblem} />
      )}
      {window.lume.kind !== 'remote' && <SaveWorkButton conversationId={conversation.id} />}
      <ChangesButton conversationId={conversation.id} log={conversation.codingLog ?? []} />
      <CodingActions conversationId={conversation.id} log={conversation.codingLog ?? []} />
      {problem && <p className="w-full text-xs text-red-300">{problem}</p>}
    </div>
  )
}

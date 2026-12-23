import { useLanguage } from '../../language'
import { useOpenChat } from '../chat/conversation'
import { Bit } from './Bit'
import { useRepos } from './repoStore'

/**
 * A new coding chat: Bit, the repository with its branch, the question and three ideas for code.
 * With a model that goes online it says that Coding works only with one that stays here.
 *
 * @param props.external outside service that receives the questions, or null
 * @param props.onPick sends the chosen idea
 * @returns the centred welcome
 */
export function CodingEmpty({ external, onPick }: { external: string | null; onPick: (text: string) => void }) {
  const words = useLanguage().testi.coding
  const { conversation } = useOpenChat()
  const repos = useRepos(conversation?.id)
  const repo = repos?.find((item) => item.id === conversation?.repoId)
  const name = repo?.name ?? ''
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-1 pb-10 text-center md:pb-16">
      <div className="si-accende">
        <Bit />
      </div>
      {repo && (
        <p className="sorge mt-1 font-mono text-xs text-white/70">
          {repo.name} · ⎇ {repo.branch}
        </p>
      )}
      <h1 className="sorge mt-4 text-3xl font-semibold tracking-tight [--n:1] sm:text-4xl">
        {words.empty.title(name)}
      </h1>
      <p className={`sorge mt-3 max-w-md text-sm [--n:2] ${external ? 'text-amber-100/80' : 'text-white/70'}`}>
        {external ? words.errors.notHere : words.empty.local}
      </p>
      <div className="mt-6 flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:justify-center">
        {words.empty.ideas.map((idea, index) => (
          <button
            key={idea.text}
            type="button"
            onClick={() => onPick(idea.ask || idea.text)}
            style={{ animationDelay: `calc(var(--accensione, 200ms) + ${90 + 80 * (index + 3)}ms)` }}
            className="sorge rounded-2xl border border-white/10 px-4 py-3 text-left text-ui text-white hover:bg-white/10 sm:rounded-full sm:px-3 sm:py-1.5 sm:text-center sm:text-sm"
          >
            {idea.text}
          </button>
        ))}
      </div>
    </div>
  )
}

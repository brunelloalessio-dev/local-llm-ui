import type { TranslateState } from '../../../../shared/translate/api'
import { useLanguage } from '../../language'

/**
 * The paragraphs where numbers, dates or names do not match, or that were not translated: the original and what came of it.
 *
 * @param props.state the translation
 * @returns the list, closed until it is asked for; when all matches, a line that says so
 */
export function TranslateDoubts({ state }: { state: TranslateState }) {
  const words = useLanguage().testi.translate
  const { doubts, doubtful, phase, unread } = state
  if (unread && !doubtful) return <p className="text-amber-100/80">{words.unread(unread)}</p>
  if (!doubtful) return phase === 'done' ? <p className="text-emerald-400">{words.fine}</p> : null
  return (
    <details>
      <summary className="cursor-pointer text-amber-100/80">{words.doubtful(doubtful)}</summary>
      <ul className="mt-2 max-h-64 divide-y divide-white/10 overflow-y-auto border-y border-white/10">
        {doubts.map(({ source, translated, why }) => (
          <li key={source} className="space-y-1 py-2">
            <p className="text-xs text-amber-100/80">{words.why[why]}</p>
            <p className="text-white/70">{source}</p>
            {translated && <p>{translated}</p>}
          </li>
        ))}
      </ul>
      {doubtful > doubts.length && <p className="mt-1 text-xs text-white/70">{words.more(doubtful - doubts.length)}</p>}
    </details>
  )
}

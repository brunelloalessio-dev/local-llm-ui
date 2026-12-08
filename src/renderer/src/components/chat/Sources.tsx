import type { UiMessage } from '../../../../shared/types'
import { messageSources } from './messages'
import { useLanguage } from '../../language'

/**
 * The sources of an answer, as links that open outside the app.
 *
 * @param props.message the answer
 * @returns the list, or null when it has no sources
 */
export function Sources({ message }: { message: UiMessage }) {
  const labels = useLanguage().testi.chat
  const sources = messageSources(message)
  if (sources.length === 0) return null
  return (
    <div className="msg-in mt-3">
      <p className="mb-1.5 text-xs text-white/55">{labels.sources}</p>
      <ul className="flex flex-col gap-1.5">
        {sources.map((source) => (
          <li key={source.url}>
            <button
              type="button"
              onClick={() => void window.lume.openExternal(source.url)}
              className="max-w-full truncate text-left text-sm text-white/75 underline decoration-white/20 underline-offset-2 hover:text-white"
            >
              {source.title}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

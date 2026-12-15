import { useRef, useState } from 'react'
import { SEMANTIC_QUERY_MAX } from '../../../../shared/limits'
import { readDocumentHits, type DocumentHit } from '../../../../shared/projectDocuments'
import { useLanguage } from '../../language'

/**
 * The search under a project's document list, in the window only. Enter looks up the words;
 * an empty field shows nothing. The pieces stay on this computer.
 *
 * @param props.projectId the project whose documents are open
 * @returns the field and, after a search, the pieces or a line saying there are none
 */
export function ProjectDocumentSearch({ projectId }: { projectId: string }) {
  const texts = useLanguage().testi.projectDocuments
  const search = window.lume.projectDocs?.search
  const [query, setQuery] = useState('')
  const [shown, setShown] = useState<{ query: string; hits: DocumentHit[] } | null>(null)
  // A search that comes back after the field was cleared, or after a newer one, must not show.
  const request = useRef(0)
  if (!search) return null

  /** Looks up the words in the field. An empty field clears the pieces. */
  function run(): void {
    const words = query.trim()
    const mine = ++request.current
    if (!words) {
      setShown(null)
      return
    }
    void search?.(projectId, words)
      .then((hits) => {
        if (request.current === mine) setShown({ query: words, hits: readDocumentHits(hits) })
      })
      .catch(() => {
        if (request.current === mine) setShown({ query: words, hits: [] })
      })
  }

  return (
    <form
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault()
        run()
      }}
    >
      <label className="block space-y-1">
        <span className="text-xs text-white/70">{texts.searchLabel}</span>
        <input
          value={query}
          maxLength={SEMANTIC_QUERY_MAX}
          placeholder={texts.searchPlaceholder}
          onChange={(event) => {
            const next = event.target.value
            setQuery(next)
            if (!next.trim()) {
              request.current += 1
              setShown(null)
            }
          }}
          className="field"
        />
      </label>
      {shown &&
        (shown.hits.length ? (
          <ul className="space-y-3">
            {shown.hits.map((hit, index) => (
              <li key={`${hit.name}-${hit.page ?? 'x'}-${index}`} className="space-y-1">
                <p className="text-sm">{hit.name}</p>
                {hit.page !== null && <p className="text-xs text-white/70">{texts.page(hit.page)}</p>}
                <p className="whitespace-pre-wrap text-sm">{hit.text}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-white/70">{texts.noHits(shown.query)}</p>
        ))}
    </form>
  )
}

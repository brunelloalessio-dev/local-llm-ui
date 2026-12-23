import type { Source } from '../../../../shared/dossier'
import { useLanguage } from '../../language'

/**
 * The document something comes from: a click opens it at its page. Plain words where it cannot be opened.
 *
 * @param props.source the document and its page
 * @param props.onOpen opens it, or null
 * @returns the button, or the words
 */
export function SourceLink({ source, onOpen }: { source: Source; onOpen: (() => void) | null }) {
  const words = useLanguage().testi.dossier
  const said = `${source.document}${source.page === null ? '' : `, ${words.page(source.page)}`}`
  if (!onOpen) return <span className="block truncate text-xs text-white/70">{said}</span>
  return (
    <button
      type="button"
      aria-label={words.openAt(said)}
      onClick={onOpen}
      className="block max-w-full truncate text-xs underline decoration-white/30 underline-offset-2 hover:decoration-white"
    >
      {said}
    </button>
  )
}

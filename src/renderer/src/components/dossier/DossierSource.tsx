import type { Source } from '../../../../shared/dossier'
import { useLanguage } from '../../language'
import { useDossierView } from './dossierView'

/**
 * Which document a figure comes from; a click opens it at its page.
 *
 * @param props.source the document and the page
 * @returns the name, as a button where it can be opened
 */
export function DossierSource({ source }: { source: Source }) {
  const words = useLanguage().testi.dossier
  const { open } = useDossierView()
  const said = `${source.document}${source.page === null ? '' : `, ${words.page(source.page)}`}`
  if (!source.document) return null
  if (!open) return <span className="block truncate text-xs text-white/70">{said}</span>
  return (
    <button
      type="button"
      aria-label={words.openAt(said)}
      onClick={() => open(source)}
      className="block max-w-full truncate text-xs underline decoration-white/30 underline-offset-4 hover:decoration-white"
    >
      {said}
    </button>
  )
}

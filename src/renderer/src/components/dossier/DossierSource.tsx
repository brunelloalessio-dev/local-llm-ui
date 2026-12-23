import type { Source } from '../../../../shared/dossier'
import { useDossierView } from './dossierView'
import { SourceLink } from './SourceLink'

/**
 * Which document a figure of the dossier comes from; a click opens it at its page.
 *
 * @param props.source the document and the page
 * @returns the name, as a button where it can be opened; nothing for something found in a chat
 */
export function DossierSource({ source }: { source: Source }) {
  const { open } = useDossierView()
  if (!source.document) return null
  return <SourceLink source={source} onOpen={open && (() => open(source))} />
}

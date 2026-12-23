import { useEffect, useState } from 'react'
import { FileSearch } from 'lucide-react'
import type { DocumentMatch } from '../../../../shared/documentFind'
import { useLanguage } from '../../language'
import type { ProjectDocumentPlace } from '../chat/useCitation'
import type { PaletteItem } from './paletteItems'

/** A document to open, with the words to colour in it. */
export type FoundPlace = ProjectDocumentPlace & { find: string }

/**
 * The lines for the words found inside the documents. Only the window of the computer has it.
 *
 * @param query - what is typed in the palette
 * @param open - opens the chosen document
 * @returns the lines
 */
export function useDocumentMatches(query: string, open: (place: FoundPlace) => void): PaletteItem[] {
  const { testi } = useLanguage()
  const [found, setFound] = useState<{ query: string; matches: DocumentMatch[] }>({ query: '', matches: [] })
  const find = window.lume.projectDocs?.find

  useEffect(() => {
    let gone = false
    // Waits for a pause in typing: every document is read at each search.
    const wait = window.setTimeout(() => {
      find?.(query).then(
        (matches) => !gone && setFound({ query, matches }),
        () => undefined
      )
    }, 150)
    return () => {
      gone = true
      window.clearTimeout(wait)
    }
  }, [find, query])

  // ! Lines of an earlier search never stand under other words.
  if (found.query !== query) return []
  const words = testi.chat.viewer
  return found.matches.map((match) => {
    const place = match.page ? (match.chapter ? words.chapterShort(match.page) : words.pageShort(match.page)) : ''
    return {
      id: `inside-${match.projectId}-${match.name}`,
      kind: 'inside',
      icon: FileSearch,
      label: [match.name, place].filter(Boolean).join(', '),
      hint: match.snippet,
      run: () => open({ projectId: match.projectId, name: match.name, page: match.page, find: query.trim() })
    }
  })
}

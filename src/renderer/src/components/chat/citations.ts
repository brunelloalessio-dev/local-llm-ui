import { createContext } from 'react'

/**
 * Opens the document an answer cites at a page. Null where it cannot be done (no PDF still on the
 * computer, or the phone): then «[pagina N]» or «[capitolo N]» stays plain text and does not look like a link.
 */
export const CitationContext = createContext<((page: number, chapter: boolean) => void) | null>(null)

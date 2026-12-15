import { createContext } from 'react'

/**
 * Opens the document an answer cites at a page. Null where it cannot be done (no PDF still on the
 * computer, or the phone): then «[pagina N]» stays plain text and does not look like a link.
 */
export const CitationContext = createContext<((page: number) => void) | null>(null)

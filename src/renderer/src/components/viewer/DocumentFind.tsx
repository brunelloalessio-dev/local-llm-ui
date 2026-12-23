import type { ReactNode } from 'react'
import { FindFieldContext } from '../common/findField'
import { DocumentFindContext, useDocumentFind } from './useDocumentFind'

/**
 * Lets the document inside be searched: its window gets the lens and the find bar.
 *
 * @param props.children the window with the document
 * @param props.words what to search from the start, with the find bar open
 * @returns the same window, with the search around it
 */
export function DocumentFind({ children, words }: { children: ReactNode; words?: string }) {
  const find = useDocumentFind(words)
  return (
    <DocumentFindContext.Provider value={find}>
      <FindFieldContext.Provider value={find.field}>{children}</FindFieldContext.Provider>
    </DocumentFindContext.Provider>
  )
}

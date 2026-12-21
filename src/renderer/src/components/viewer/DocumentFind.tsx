import type { ReactNode } from 'react'
import { FindFieldContext } from '../common/findField'
import { DocumentFindContext, useDocumentFind } from './useDocumentFind'

/**
 * Lets the document inside be searched: its window gets the lens and the find bar.
 *
 * @param props.children the window with the document
 * @returns the same window, with the search around it
 */
export function DocumentFind({ children }: { children: ReactNode }) {
  const find = useDocumentFind()
  return (
    <DocumentFindContext.Provider value={find}>
      <FindFieldContext.Provider value={find.field}>{children}</FindFieldContext.Provider>
    </DocumentFindContext.Provider>
  )
}

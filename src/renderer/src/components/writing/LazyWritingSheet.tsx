import { lazy } from 'react'

/**
 * `WritingSheet`, loaded apart the first time a text opens: the editor weighs more than the chat around it.
 * Use it inside a `Suspense`.
 */
export const LazyWritingSheet = lazy(() =>
  import('./WritingSheet').then((module) => ({ default: module.WritingSheet }))
)

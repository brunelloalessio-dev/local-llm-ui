import { lazy } from 'react'

/**
 * `SheetGrid`, loaded apart the first time a sheet opens: react-data-grid stays out of the app's start.
 * Use it inside a `Suspense`.
 */
export const LazySheetGrid = lazy(() => import('./SheetGrid').then((module) => ({ default: module.SheetGrid })))

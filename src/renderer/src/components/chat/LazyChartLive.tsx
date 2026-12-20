import { lazy } from 'react'

/**
 * `ChartLive`, loaded apart the first time an answer has a chart: Recharts stays out of the app's start.
 * Use it inside a `Suspense` that shows the plain drawing meanwhile.
 */
export const LazyChartLive = lazy(() => import('./ChartLive').then((module) => ({ default: module.ChartLive })))

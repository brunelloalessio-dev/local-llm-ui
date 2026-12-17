import { useState } from 'react'
import { YearSheet } from '../components/settings/YearSheet'

/** The device remembers the last year whose window was shown. */
const SEEN_KEY = 'lume-year-seen'

/** @returns true from 26 December to 31 December, when the window of the year opens by itself */
function yearEnds(now: Date): boolean {
  return now.getMonth() === 11 && now.getDate() >= 26
}

/**
 * Opens «Your year with Fioca» once, in the last days of December, on each device. No props.
 *
 * @returns the window, or nothing
 */
export function YearAuto() {
  const [open, setOpen] = useState(() => {
    const now = new Date()
    if (!yearEnds(now)) return false
    try {
      return localStorage.getItem(SEEN_KEY) !== String(now.getFullYear())
    } catch {
      return false
    }
  })
  if (!open) return null
  return (
    <YearSheet
      onClose={() => {
        try {
          localStorage.setItem(SEEN_KEY, String(new Date().getFullYear()))
        } catch {
          // Not kept: the window may come back at the next start, which is harmless.
        }
        setOpen(false)
      }}
    />
  )
}

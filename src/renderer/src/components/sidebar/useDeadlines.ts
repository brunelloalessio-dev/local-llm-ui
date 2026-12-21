// The deadlines of the documents for the week sheet, read from the computer.
import { useCallback, useEffect, useState } from 'react'
import type { ListedDeadline } from '../../../../shared/deadlines'

/**
 * Reads the deadlines and takes the wrong ones away.
 *
 * @returns the list (null while it is read), whether there is a Reminders app, the one just taken away, and
 * `hide`, which takes one away or brings it back
 */
export function useDeadlines() {
  const [found, setFound] = useState<{ items: ListedDeadline[]; reminders: boolean } | null>(null)
  const [removed, setRemoved] = useState<string | null>(null)
  const read = useCallback(() => window.lume.deadlines?.list().then(setFound, () => setFound(null)), [])
  useEffect(() => void read(), [read])

  /** Takes one away, or brings it back, and reads the list again. */
  const hide = async (mark: string, hidden: boolean) => {
    await window.lume.deadlines?.hide(mark, hidden)
    setRemoved(hidden ? mark : null)
    await read()
  }
  return { found, removed, hide }
}

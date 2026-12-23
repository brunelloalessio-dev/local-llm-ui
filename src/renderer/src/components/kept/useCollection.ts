// The collection as the sheet shows it: read when it opens, and again when a sheet opened from it is closed.
import { useEffect, useRef, useState } from 'react'
import type { KeptEntry, KeptThing } from '../../../../shared/kept'
import { useLanguage } from '../../language'
import { showKept, takeWantedKept } from './keptStore'
import { openWriting } from '../writing/writingStore'
import { openKeptSheet, useOpenSheet } from '../sheet/sheetStore'

/**
 * Reads the collection and changes it.
 *
 * @returns the list (null while it is read), what went wrong, the table or chart on screen, and what can be done
 */
export function useCollection() {
  const words = useLanguage().testi.kept
  const [entries, setEntries] = useState<KeptEntry[] | null>(null)
  const [problem, setProblem] = useState('')
  const [shown, setShown] = useState<KeptThing | null>(null)
  const sheetOpen = useOpenSheet() !== null

  useEffect(() => {
    if (sheetOpen) return
    let gone = false
    window.lume.leggiRaccolta().then(
      (list) => !gone && setEntries(list),
      () => !gone && setProblem(words.failed)
    )
    return () => {
      gone = true
    }
  }, [sheetOpen, words])

  /** Runs a change that gives the new list back. */
  const change = (call: Promise<KeptEntry[]>) =>
    call.then(
      (list) => {
        setProblem('')
        setEntries(list)
      },
      () => setProblem(words.failed)
    )

  /** Opens a sheet to write in it, or shows a table or a chart. */
  const open = async (id: string) => {
    const thing = await window.lume.apriTenuta(id).catch(() => undefined)
    setProblem(thing === undefined ? words.failed : thing ? '' : words.gone)
    if (thing?.kind === 'sheet' && thing.grid)
      openKeptSheet(thing.id, thing.name, { grid: thing.grid, doubts: thing.doubts })
    else if (thing?.writing) {
      // It opens beside the chat, not over it.
      showKept(false)
      openWriting(thing.id)
    } else if (thing) setShown(thing)
  }
  const first = useRef(open)
  useEffect(() => {
    // Asked for by name, from the palette: it opens on it.
    const id = takeWantedKept()
    if (id) void first.current(id)
  }, [])

  return {
    entries,
    problem,
    shown,
    close: () => setShown(null),
    rename: (id: string, name: string) => change(window.lume.rinominaTenuta(id, name)),
    takeAway: (id: string) => change(window.lume.togliTenuta(id)),
    open
  }
}

export type Collection = ReturnType<typeof useCollection>

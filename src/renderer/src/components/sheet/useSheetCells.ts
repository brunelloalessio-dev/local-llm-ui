// The cells of the open sheet, with the changes that can be taken back.
import { useEffect, useReducer } from 'react'
import { SHEET_UNDO_MAX } from '../../../../shared/limits'

/** The cells now, those before each change, and those taken back. `writing` is the cell a word is being typed in. */
type History = { past: string[][][]; now: string[][]; future: string[][][]; writing?: string }
type Action = { type: 'change'; grid: string[][]; writing?: string } | { type: 'undo' } | { type: 'redo' }

/** Moves through the history of the sheet. */
function next(state: History, action: Action): History {
  if (action.type === 'change') {
    if (action.grid === state.now) return state
    // The letters typed one after the other in a cell are one change, not ten.
    const same = action.writing !== undefined && action.writing === state.writing
    const past = same ? state.past : [...state.past, state.now].slice(-SHEET_UNDO_MAX)
    return { past, now: action.grid, future: [], writing: action.writing }
  }
  const [from, to] = action.type === 'undo' ? [state.past, state.future] : [state.future, state.past]
  const grid = from.at(-1)
  if (!grid) return state
  const [left, grown] = [from.slice(0, -1), [...to, state.now]]
  return action.type === 'undo' ? { past: left, now: grid, future: grown } : { past: grown, now: grid, future: left }
}

/**
 * Holds the cells of a sheet.
 *
 * @param start - the cells as opened
 * @returns the cells, what changes them, and what takes the last change back
 */
export function useSheetCells(start: string[][]) {
  const [state, send] = useReducer(next, { past: [], now: start, future: [] })
  // ⌘Z and ⇧⌘Z (Ctrl on Windows, where Ctrl+Y does it again too). ! On the window: once a menu of the sheet has
  // closed the focus may be on nothing inside it.
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.altKey) return
      const key = event.key.toLowerCase()
      const again = (key === 'z' && event.shiftKey) || (key === 'y' && event.ctrlKey)
      if (!again && key !== 'z') return
      // A cell being written undoes its own letters.
      if (event.target instanceof HTMLInputElement && event.target.closest('[data-escape-keeps]')) return
      event.preventDefault()
      send({ type: again ? 'redo' : 'undo' })
    }
    window.addEventListener('keydown', press, true)
    return () => window.removeEventListener('keydown', press, true)
  }, [])

  return {
    grid: state.now,
    canUndo: state.past.length > 0,
    /** Takes new cells. @param writing - names the cell while it is typed in, letter by letter */
    set: (grid: string[][], writing?: string) => send({ type: 'change', grid, writing }),
    undo: () => send({ type: 'undo' })
  }
}

export type SheetCells = ReturnType<typeof useSheetCells>

// The cells of the open sheet, with the changes that can be taken back.
import { useEffect, useReducer } from 'react'
import { SHEET_UNDO_MAX } from '../../../../shared/limits'
import { marksAfter, marksOf, reshaped } from '../../../../shared/sheetMarks'
import type { Line } from '../../../../shared/sheetShape'

/** The cells, and the marks of those read badly on a photo, if there are any. */
export type Cells = { grid: string[][]; marks?: string[][] }
/** The cells now, those before each change, and those taken back. `writing` is the cell a word is being typed in. */
type History = { past: Cells[]; now: Cells; future: Cells[]; writing?: string }
type Action = { type: 'change'; to: (now: Cells) => Cells; writing?: string } | { type: 'undo' } | { type: 'redo' }

/** Moves through the history of the sheet. */
function next(state: History, action: Action): History {
  if (action.type === 'change') {
    const now = action.to(state.now)
    if (now.grid === state.now.grid && now.marks === state.now.marks) return state
    // The letters typed one after the other in a cell are one change, not ten.
    const same = action.writing !== undefined && action.writing === state.writing
    const past = same ? state.past : [...state.past, state.now].slice(-SHEET_UNDO_MAX)
    return { past, now, future: [], writing: action.writing }
  }
  const [from, to] = action.type === 'undo' ? [state.past, state.future] : [state.future, state.past]
  const cells = from.at(-1)
  if (!cells) return state
  const [left, grown] = [from.slice(0, -1), [...to, state.now]]
  return action.type === 'undo' ? { past: left, now: cells, future: grown } : { past: grown, now: cells, future: left }
}

/**
 * Holds the cells of a sheet.
 *
 * @param start - the cells as opened
 * @param doubts - the row and column of those to check
 * @returns the cells, what changes them, and what takes the last change back
 */
export function useSheetCells(start: string[][], doubts?: [number, number][]) {
  const [state, send] = useReducer(next, null, () => ({
    past: [],
    now: { grid: start, marks: marksOf(start, doubts) },
    future: []
  }))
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
    /** The cells and the marks together: the same object until something changes. */
    now: state.now,
    grid: state.now.grid,
    marks: state.now.marks,
    canUndo: state.past.length > 0,
    /** Takes new cells. @param writing - names the cell while it is typed in, letter by letter */
    set: (grid: string[][], writing?: string) =>
      send({
        type: 'change',
        to: (now) => (grid === now.grid ? now : { grid, marks: marksAfter(now.marks, now.grid, grid) }),
        writing
      }),
    /** Adds, takes away or sorts lines, with their marks. @param line - what it moves: sorting moves rows */
    reshape: (change: (grid: string[][]) => string[][], line: Line) =>
      send({ type: 'change', to: ({ grid, marks }) => reshaped(grid, marks, change, line) }),
    /** Says that a cell was read right. */
    settle: (row: number, column: number) =>
      send({
        type: 'change',
        to: ({ grid, marks }) => ({
          grid,
          marks: marks?.map((line, r) => (r === row ? line.map((mark, c) => (c === column ? '' : mark)) : line))
        })
      }),
    undo: () => send({ type: 'undo' })
  }
}

export type SheetCells = ReturnType<typeof useSheetCells>

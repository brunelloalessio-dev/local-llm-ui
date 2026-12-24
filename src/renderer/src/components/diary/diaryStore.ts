/**
 * Whether the diary is open, and what is not kept yet: the words told or written and the pages being corrected. They
 * outlive the sheet, so that Escape, a click outside or the lock of the window loses nothing.
 */
import { useSyncExternalStore } from 'react'
import { DIARY_EARS_END_MS } from '../../../../shared/limits'

/** What is still to keep: the text, whether it was told, so with hesitations to take out, and the day it was begun. */
export type DiaryDraft = { text: string; told: boolean; day: string }

/** A page being corrected: the text in the box, and the page as it was then. */
export type DiaryEdit = { text: string; from: string }

let open = false
// ! Only in memory, for this run: on disk the diary is written by the computer alone, encrypted with the chats.
let draft: DiaryDraft | null = null
let turn = 0
let edits: Record<string, DiaryEdit | undefined> = {}
// The last words come a moment after one says «I am done»: until then the ears are «ending».
let ears: 'off' | 'on' | 'ending' = 'off'
let earsTimer = 0
const listeners = new Set<() => void>()

/** Tells the sheet that something here is different. */
function changed(): void {
  for (const listener of listeners) listener()
}

/** Listens to this store. @returns what stops it */
function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/**
 * Opens or closes the diary. A draft with nothing in it does not wait for the next time.
 *
 * @param value - true to open
 */
export function showDiary(value: boolean): void {
  open = value
  if (!value && !draft?.text.trim()) draft = null
  changed()
}

/** @returns whether the sheet is open */
export const useDiaryOpen = (): boolean => useSyncExternalStore(subscribe, () => open)

/** @returns the words not kept yet, or null */
export const useDiaryDraft = (): DiaryDraft | null => useSyncExternalStore(subscribe, () => draft)

/**
 * Writes the draft by hand, or forgets it. ! From here on the ears no longer write in it: their last words come a moment
 * after they stop, and would cover a correction or bring back what was thrown away.
 *
 * @param next - the new draft; null when it was kept or thrown away
 */
export function writeDraft(next: DiaryDraft | null): void {
  turn += 1
  draft = next
  changed()
}

/** @returns the pages being corrected, by day */
export const useDiaryEdits = (): Record<string, DiaryEdit | undefined> => useSyncExternalStore(subscribe, () => edits)

/**
 * Opens a page to correct it, writes in it, or closes it.
 *
 * @param day - which one
 * @param edit - its text now; null when it was saved or left as it was
 */
export function writeEdit(day: string, edit: DiaryEdit | null): void {
  edits = { ...edits, [day]: edit ?? undefined }
  changed()
}

/** @returns whether the last words may still arrive: nothing can be kept, corrected or told again yet */
export const useEarsEnding = (): boolean => useSyncExternalStore(subscribe, () => ears === 'ending')

/** The ears are open. */
export function earsOpen(): void {
  window.clearTimeout(earsTimer)
  ears = 'on'
  changed()
}

/** The ears said their last word, or never opened. */
export function earsEnded(): void {
  window.clearTimeout(earsTimer)
  ears = 'off'
  changed()
}

/** One said «I am done»: the last words are waited for, but not for ever. */
export function earsClosing(): void {
  if (ears !== 'on') return
  ears = 'ending'
  earsTimer = window.setTimeout(earsEnded, DIARY_EARS_END_MS)
  changed()
}

/**
 * Begins a draft that is told.
 *
 * @param day - today, `yyyy-MM-dd`
 * @returns what takes the words heard so far, until somebody writes in the draft
 */
export function tellDraft(day: string): (words: string) => void {
  writeDraft({ text: '', told: true, day })
  const mine = turn
  return (text) => {
    if (mine !== turn) return
    draft = { text, told: true, day }
    changed()
  }
}

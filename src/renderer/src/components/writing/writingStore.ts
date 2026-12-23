/**
 * Which text is open beside the chat. The menu of the message box, the collection, the cards and the panel share it,
 * and whoever sends a message asks here what goes with it.
 */
import { useSyncExternalStore } from 'react'

/**
 * The open text. `asked` grows when it is asked for again, so the panel looks for what is new in it; `sheet` is another
 * number for each text opened, and stays when the open one goes on in a copy.
 */
export type OpenWriting = { id: string; asked: number; sheet: number }

/** How long a message waits for the last words to be saved before it leaves anyway. */
const SAVE_WAIT_MS = 2000

let current: OpenWriting | null = null
let sheets = 0
let save: (() => Promise<string>) | null = null
const listeners = new Set<() => void>()

/** Opens a text, or closes it. @param id the text, null for none */
export function openWriting(id: string | null): void {
  const same = current?.id === id ? current : null
  current = id ? { id, asked: (same?.asked ?? 0) + 1, sheet: same?.sheet ?? (sheets += 1) } : null
  for (const listener of listeners) listener()
}

/** The open text goes on under another id, with the same editor. @param id the copy */
export function writingMoved(id: string): void {
  if (current) current = { ...current, id }
  for (const listener of listeners) listener()
}

/** @returns the text open beside the chat, or null */
export function useOpenWriting(): OpenWriting | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => current
  )
}

/**
 * The editor says how to save what is in it.
 *
 * @param how saves it and gives the id it is kept under
 * @returns undoes it, when the editor goes
 */
export function onSaveWriting(how: () => Promise<string>): () => void {
  save = how
  return () => {
    if (save === how) save = null
  }
}

/**
 * Saves the last words typed, so that the model reads the text as it is on screen.
 *
 * @returns the id of the open text, or nothing when none is open
 */
export async function writingToSend(): Promise<string | undefined> {
  if (!current) return undefined
  const { id } = current
  if (!save) return id
  return Promise.race([
    save().catch(() => id),
    new Promise<string>((resolve) => setTimeout(() => resolve(id), SAVE_WAIT_MS))
  ])
}

/**
 * Makes an empty text and opens it.
 *
 * @param chatId the chat it is born beside, if any
 * @returns what went wrong, empty when it is open
 */
export async function newWriting(chatId?: string): Promise<string> {
  const made = await window.lume.tieni({ kind: 'text', name: '', writing: { text: '' }, chatId })
  if (made.id) openWriting(made.id)
  return made.errore ?? ''
}

/**
 * Logic for the menu bar flame that «breathes» while Fioca writes. No Electron here: the icon
 * is a bitmap in, a bitmap out, so it can be tested.
 */
import type { ChatEvent } from './chatEvent'

/** How many rows (at the icon's own size) the flame loses in each step of one breath. */
export const FLAME_BREATH = [0, 2, 4, 2] as const

/**
 * Makes the flame shorter by clearing its top rows: the first rows that have something drawn.
 *
 * @param bitmap - the icon as 4 bytes per pixel (alpha is the fourth)
 * @param width - the width in pixels
 * @param rows - how many drawn rows to clear
 * @returns a new bitmap; the one given is not touched
 */
export function shortenFlame(bitmap: Uint8Array, width: number, rows: number): Uint8Array {
  const out = Uint8Array.from(bitmap)
  const height = Math.floor(bitmap.length / (width * 4))
  let cleared = 0
  for (let y = 0; y < height && cleared < rows; y += 1) {
    let drawn = false
    for (let x = 0; x < width; x += 1) {
      const at = (y * width + x) * 4
      if (out[at + 3] > 0) {
        drawn = true
        out.fill(0, at, at + 4)
      }
    }
    if (drawn) cleared += 1
  }
  return out
}

/**
 * Keeps the set of chats that are being answered up to date.
 *
 * @param writing - the chats now being written, changed in place
 * @param event - what the computer just announced
 * @returns true when the set changed, so the icon must be redrawn
 */
export function trackWriting(writing: Set<string>, event: ChatEvent): boolean {
  const before = writing.size
  if (event.type === 'inizio') writing.add(event.conversation.id)
  else if (event.type === 'done' || event.type === 'aborted') writing.delete(event.conversation.id)
  else if (event.type === 'error') writing.delete(event.conversationId)
  return writing.size !== before
}

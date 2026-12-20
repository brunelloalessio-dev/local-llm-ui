/**
 * Logic for the menu bar flame that «breathes» while Fioca writes. No Electron here: the icon
 * is a bitmap in, a bitmap out, so it can be tested.
 */
import type { ChatEvent } from './chatEvent'

/**
 * How many rows (at the size on screen) the flame loses in each step of one breath.
 * ! The flame is about 6 points tall: more than 2 squashes it into a blob.
 */
export const FLAME_BREATH = [0, 1, 2, 1] as const

/**
 * How many pixels of one row are drawn.
 *
 * @param bitmap - the icon as 4 bytes per pixel (alpha is the fourth)
 * @param width - the width in pixels
 * @param y - the row
 * @returns the count of pixels with some alpha
 */
function drawnIn(bitmap: Uint8Array, width: number, y: number): number {
  let count = 0
  for (let x = 0; x < width; x += 1) if (bitmap[(y * width + x) * 4 + 3] > 0) count += 1
  return count
}

/**
 * Finds the flame: the drawn rows at the top, down to where the wick starts (a row much
 * narrower than the widest row above it).
 *
 * @param bitmap - the icon as 4 bytes per pixel
 * @param width - the width in pixels
 * @returns the first and last row of the flame, or null if nothing is drawn
 */
function flameRows(bitmap: Uint8Array, width: number): { top: number; bottom: number } | null {
  const height = Math.floor(bitmap.length / (width * 4))
  let top = -1
  let widest = 0
  for (let y = 0; y < height; y += 1) {
    const drawn = drawnIn(bitmap, width, y)
    if (top < 0) {
      if (drawn > 0) top = y
      widest = drawn
      continue
    }
    if (drawn === 0 || drawn * 4 <= widest) return { top, bottom: y - 1 }
    widest = Math.max(widest, drawn)
  }
  return top < 0 ? null : { top, bottom: height - 1 }
}

/**
 * Makes the flame lower by squeezing it onto its wick: the tip stays round and the base stays
 * where it was, instead of being cut flat. Rows below the flame are not touched.
 *
 * @param bitmap - the icon as 4 bytes per pixel (alpha is the fourth)
 * @param width - the width in pixels
 * @param rows - how many rows lower the flame gets
 * @returns a new bitmap; the one given is not touched
 */
export function shortenFlame(bitmap: Uint8Array, width: number, rows: number): Uint8Array {
  const out = Uint8Array.from(bitmap)
  const flame = flameRows(bitmap, width)
  if (!flame || rows <= 0) return out
  const tall = flame.bottom - flame.top + 1
  // At least one row is left, so the flame never goes out.
  const low = Math.max(1, tall - rows)
  const rowBytes = width * 4
  out.fill(0, flame.top * rowBytes, (flame.bottom + 1) * rowBytes)
  for (let y = 0; y < low; y += 1) {
    // The first and last rows (tip and base) are kept; a flame of one row keeps its widest middle.
    const from = flame.top + (low === 1 ? Math.floor(tall / 2) : Math.floor((y * (tall - 1)) / (low - 1)))
    const to = flame.bottom - low + 1 + y
    out.set(bitmap.subarray(from * rowBytes, (from + 1) * rowBytes), to * rowBytes)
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

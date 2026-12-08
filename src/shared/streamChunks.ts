/**
 * Pieces of an answer say where they go: so receiving them twice, or after reading
 * the state again, doubles nothing.
 */

/**
 * Adds a piece of text to what is already there.
 *
 * @param before Text so far.
 * @param chunk The new piece.
 * @param from Position it starts at; at the end if missing.
 * @returns The joined text.
 * @example appendChunk('ciao', 'ao!', 2) // 'ciao!'
 */
export function appendChunk(before: string, chunk: string, from?: number): string {
  if (!chunk) return before
  return before.slice(0, from ?? before.length) + chunk
}

/**
 * Same idea for lists: puts an item at its place.
 *
 * @param list The list; not changed.
 * @param entry The item.
 * @param index Its position; appended if missing.
 * @returns A new list.
 */
export function setEntry<T>(list: T[], entry: T, index?: number): T[] {
  const copy = list.slice()
  copy[index ?? copy.length] = entry
  return copy
}

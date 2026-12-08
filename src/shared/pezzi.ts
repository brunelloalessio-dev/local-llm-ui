/**
 * Pieces of an answer say where they go: so receiving them twice, or after reading
 * the state again, doubles nothing.
 */

/**
 * Adds a piece of text to what is already there.
 *
 * @param prima Text so far.
 * @param pezzo The new piece.
 * @param da Position it starts at; at the end if missing.
 * @returns The joined text.
 * @example unisciPezzo('ciao', 'ao!', 2) // 'ciao!'
 */
export function unisciPezzo(prima: string, pezzo: string, da?: number): string {
  if (!pezzo) return prima
  return prima.slice(0, da ?? prima.length) + pezzo
}

/**
 * Same idea for lists: puts an item at its place.
 *
 * @param elenco The list; not changed.
 * @param voce The item.
 * @param indice Its position; appended if missing.
 * @returns A new list.
 */
export function mettiVoce<T>(elenco: T[], voce: T, indice?: number): T[] {
  const nuovo = elenco.slice()
  nuovo[indice ?? nuovo.length] = voce
  return nuovo
}

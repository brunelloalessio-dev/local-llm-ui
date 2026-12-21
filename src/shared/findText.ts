/** Finds what somebody types in the text of a document. Logic only, with no Electron and no DOM. */
import { FIND_MATCHES_MAX } from './limits'
import { fold } from './memorySearch'

/** Where a match starts and ends in the text. */
export type TextMatch = { start: number; end: number }

/**
 * Every place of a text where some words are, whatever the capitals, the accents and the spaces between them.
 *
 * @param text - the text to look in
 * @param query - what is looked for
 * @param most - how many are enough
 * @returns the places, in order
 * @example findAll('La città', 'CITTA') // [{ start: 3, end: 8 }]
 */
export function findAll(text: string, query: string, most = FIND_MATCHES_MAX): TextMatch[] {
  const words = fold(query).split(/\s+/).filter(Boolean)
  if (!words.length) return []
  const pattern = new RegExp(words.map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+'), 'g')
  const out: TextMatch[] = []
  for (const match of fold(text).matchAll(pattern)) {
    if (out.length >= most) break
    out.push({ start: match.index, end: match.index + match[0].length })
  }
  return out
}

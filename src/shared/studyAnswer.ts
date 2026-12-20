/**
 * «Quiz me» on the study cards: the person writes an answer to the question, and Fioca shows the
 * answer of the card with what was missing from what was written. The check is done here, word by
 * word, without the model: it works offline, from the phone too, and it cannot invent. Logic only.
 */
import { STUDY_MISSING_MAX } from './limits'
import { fold, STOP_WORDS } from './memorySearch'
import { stem } from './projectDocuments'

/** Longer words that say nothing about the subject, in Italian and English. */
const EMPTY_WORDS = new Set([
  'sono',
  'come',
  'anche',
  'questo',
  'questa',
  'quando',
  'dove',
  'perche',
  'loro',
  'essere',
  'viene',
  'stato',
  'stata',
  'that',
  'with',
  'this',
  'from',
  'they',
  'have',
  'were',
  'their',
  'which',
  'also',
  'into'
])

/**
 * The words of a text that carry its content: numbers, and words of four letters or more that are not empty.
 *
 * @param text - any text
 * @returns each word once, as written, with its root
 */
function contentWords(text: string): { word: string; root: string }[] {
  const out: { word: string; root: string }[] = []
  for (const word of text.match(/[\p{L}\p{N}]+/gu) ?? []) {
    const folded = fold(word)
    const number = /^\p{N}+$/u.test(folded)
    if (!(number ? folded.length >= 2 : folded.length >= 4) || STOP_WORDS.has(folded) || EMPTY_WORDS.has(folded))
      continue
    const root = number ? folded : stem(folded)
    if (!out.some((item) => item.root === root)) out.push({ word, root })
  }
  return out
}

/**
 * Whether two roots are the same word: equal, or one the start of the other and long enough, because the
 * cut root of «crescono» and «cresce» is not the same.
 *
 * @param a - a root
 * @param b - another root
 * @returns true for the same word
 */
const sameRoot = (a: string, b: string): boolean =>
  a === b || (Math.min(a.length, b.length) >= 4 && (a.startsWith(b) || b.startsWith(a)))

/**
 * What the answer of the card says that the written answer does not, in the order of the card.
 *
 * @param expected - the answer of the card
 * @param given - what the person wrote
 * @param question - the question of the card: its words were given, so they are never «missing»
 * @returns at most `STUDY_MISSING_MAX` words, as the card writes them; none when everything was said
 * @example missingPoints('La pace di Westfalia nel 1648', 'Westfalia') // ['pace', '1648']
 */
export function missingPoints(expected: string, given: string, question = ''): string[] {
  const said = [...contentWords(given), ...contentWords(question)].map((item) => item.root)
  return contentWords(expected)
    .filter((item) => !said.some((root) => sameRoot(root, item.root)))
    .map((item) => item.word)
    .slice(0, STUDY_MISSING_MAX)
}

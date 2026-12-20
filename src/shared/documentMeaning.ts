/**
 * Search by meaning in the documents of a project: the pieces are turned into numbers by the small model
 * of Ollama (see `semantic.ts`), and the model's question is matched to them beside the words (BM25).
 * Logic only, with no Electron and no DOM: the main process makes the numbers and keeps them.
 */
import { DOCUMENT_SEARCH_RESULTS, SEMANTIC_MIN_SCORE } from './limits'
import { cosine } from './semantic'

/**
 * A short fingerprint of the pieces of a project, to know whether its numbers are still the right ones.
 *
 * @param texts - the text of each piece, in order
 * @returns the same text for the same pieces, another one as soon as a piece changes
 * @example pieceStamp(['a', 'b']) !== pieceStamp(['a', 'c']) // true
 */
export function pieceStamp(texts: string[]): string {
  // FNV-1a over the characters: not a secret, only a way to see that something changed.
  let hash = 0x811c9dc5
  for (const text of texts) {
    for (let i = 0; i < text.length; i += 1) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193) >>> 0
    hash = Math.imul(hash ^ 0x1f, 0x01000193) >>> 0
  }
  return `${texts.length}:${hash.toString(16)}`
}

/**
 * The positions of the pieces that are about the same as the question, best first.
 *
 * @param query - the numbers of the question
 * @param vectors - the numbers of each piece, in order
 * @returns at most `DOCUMENT_SEARCH_RESULTS` positions that score at least `SEMANTIC_MIN_SCORE`
 */
export function rankPiecesByMeaning(query: number[], vectors: number[][]): number[] {
  return vectors
    .map((vector, at) => ({ at, score: cosine(query, vector) }))
    .filter((item) => item.score >= SEMANTIC_MIN_SCORE)
    .sort((a, b) => b.score - a.score)
    .slice(0, DOCUMENT_SEARCH_RESULTS)
    .map((item) => item.at)
}

/**
 * Joins the pieces found by words and by meaning in one list (reciprocal rank fusion): a piece both
 * lists like goes first, and each list keeps its own best pieces.
 *
 * @param byWords - positions found by words, best first
 * @param byMeaning - positions found by meaning, best first
 * @returns at most `DOCUMENT_SEARCH_RESULTS` positions, each once
 * @example fuseRanks([3, 1], [1, 7]) // [1, 3, 7]
 */
export function fuseRanks(byWords: number[], byMeaning: number[]): number[] {
  const score = new Map<number, number>()
  for (const list of [byWords, byMeaning])
    list.forEach((at, rank) => score.set(at, (score.get(at) ?? 0) + 1 / (60 + rank)))
  return [...score.entries()]
    .sort((a, b) => b[1] - a[1] || a[0] - b[0])
    .slice(0, DOCUMENT_SEARCH_RESULTS)
    .map(([at]) => at)
}

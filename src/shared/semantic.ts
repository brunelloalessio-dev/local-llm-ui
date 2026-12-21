/**
 * Search by meaning: each chat becomes one list of numbers (an embedding) and the chats whose numbers point the
 * same way as the question are the ones about the same thing. Logic only: the computer asks the model for the numbers.
 */
import {
  MEANING_MEMORY_SHARE,
  SEMANTIC_CHAT_CHARS,
  SEMANTIC_DOC_CHARS,
  SEMANTIC_MIN_SCORE,
  SEMANTIC_RESULTS
} from './limits'

/** The model that makes the numbers: about 600 MB, understands Italian and many other languages. */
export const EMBEDDING_MODEL = 'embeddinggemma'

/**
 * Whether a model only makes numbers for search and cannot hold a chat: it must not appear among the models to answer with.
 *
 * @param name - the model as the server lists it, such as `embeddinggemma:latest`
 * @returns true for an embedding model
 * @example isEmbeddingModel('nomic-embed-text:latest') // true
 */
export function isEmbeddingModel(name: string): boolean {
  return /embed|sentence-transformer|(^|[/:])(bge|all-minilm|paraphrase-multilingual)\b/i.test(name)
}

/** The model is trained with these two openings: one for a question, one for what is searched. */
export const QUERY_PREFIX = 'task: search result | query: '
export const DOCUMENT_PREFIX = 'title: none | text: '

/**
 * The text that stands for a chat: its title and the start of what was said, cut to the size the model reads.
 *
 * @param chat - title and messages
 * @returns the text to turn into numbers, empty if the chat has nothing to say
 */
export function chatEmbeddingText(chat: {
  title: string
  messages: { content: string; documenti?: { nome: string; testo: string }[] }[]
}): string {
  // The name and the start of an attached document say what the chat is about as much as the messages do.
  const parts = [
    chat.title.trim(),
    ...chat.messages.flatMap((message) => [
      message.content.replace(/\s+/g, ' ').trim(),
      ...(message.documenti ?? []).map(
        (document) => `${document.nome}: ${document.testo.replace(/\s+/g, ' ').trim().slice(0, SEMANTIC_DOC_CHARS)}`
      )
    ])
  ]
  return parts.filter(Boolean).join('\n').slice(0, SEMANTIC_CHAT_CHARS)
}

/**
 * How much two lists of numbers point the same way.
 *
 * @param a - one embedding
 * @param b - another one
 * @returns from -1 to 1, 0 when they cannot be compared
 */
export function cosine(a: number[], b: number[]): number {
  if (a.length === 0 || a.length !== b.length) return 0
  let dot = 0
  let normA = 0
  let normB = 0
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i]
    normA += a[i] * a[i]
    normB += b[i] * b[i]
  }
  return normA && normB ? dot / Math.sqrt(normA * normB) : 0
}

/**
 * The chats that are about the same as a question, best first.
 *
 * @param query - the embedding of the question
 * @param chats - id and embedding of each chat
 * @returns at most `SEMANTIC_RESULTS` ids, the ones that score at least `SEMANTIC_MIN_SCORE`
 */
export function rankByMeaning(query: number[], chats: { id: string; vector: number[] }[]): string[] {
  return chats
    .map((chat) => ({ id: chat.id, score: cosine(query, chat.vector) }))
    .filter((entry) => entry.score >= SEMANTIC_MIN_SCORE)
    .sort((a, b) => b.score - a.score)
    .slice(0, SEMANTIC_RESULTS)
    .map((entry) => entry.id)
}

/**
 * Reads the numbers of an answer of the model server, which is not trusted.
 *
 * @param value - the `embeddings` field of the answer
 * @returns one list of finite numbers per text, or null if the answer does not have that shape
 */
export function readEmbeddings(value: unknown, count: number): number[][] | null {
  if (!Array.isArray(value) || value.length !== count) return null
  const lists: number[][] = []
  for (const item of value) {
    if (!Array.isArray(item) || item.length < 1 || !item.every((n) => typeof n === 'number' && Number.isFinite(n)))
      return null
    lists.push(item as number[])
  }
  return lists
}

/**
 * Whether the small embedding model fits in memory beside the models already loaded, so that using it
 * during a reply never pushes the chat model out. Half again its size is counted, for its context.
 *
 * @param loaded - bytes of the models in memory now
 * @param embedder - bytes of the embedding model on disk
 * @param total - bytes of memory of the computer
 * @returns true when there is room
 * @example roomBeside(9e9, 6e8, 24e9) // true
 */
export function roomBeside(loaded: number, embedder: number, total: number): boolean {
  if (!(embedder > 0) || !(total > 0) || !(loaded >= 0)) return false
  return loaded + embedder * 1.5 <= total * MEANING_MEMORY_SHARE
}

/** One chat as the index remembers it: its id and the moment the numbers were made from. */
export type IndexStamp = { id: string; updatedAt: number }

/**
 * Which chats need new numbers, and which numbers belong to chats that are gone.
 * A chat with nothing to say is left as it is: there is no text to turn into numbers.
 *
 * @param chats - the chats to keep, with the text that would be indexed
 * @param known - what the index already holds
 * @returns the ids to remake and the ids to forget
 * @example meaningIndexWork([{ id: 'a', updatedAt: 2, text: 'x' }], [{ id: 'a', updatedAt: 1 }])
 */
export function meaningIndexWork(
  chats: { id: string; updatedAt: number; text: string }[],
  known: IndexStamp[]
): { embed: string[]; drop: string[] } {
  const live = new Set(chats.map((chat) => chat.id))
  const knownAt = new Map(known.map((entry) => [entry.id, entry.updatedAt]))
  return {
    embed: chats.filter((chat) => chat.text && knownAt.get(chat.id) !== chat.updatedAt).map((chat) => chat.id),
    drop: known.filter((entry) => !live.has(entry.id)).map((entry) => entry.id)
  }
}

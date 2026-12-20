// Search by meaning in the documents of a project: the pieces of each project are turned into numbers by the
// small model of Ollama on this computer while Fioca is not writing, and a reply only reads them.
import { app } from 'electron'
import { readFileSync, renameSync, writeFileSync } from 'fs'
import { join } from 'path'
import { totalmem } from 'os'
import { SEMANTIC_BATCH } from '../shared/limits'
import { externalService } from '../shared/modelLocation'
import { isLocalOllama } from '../shared/download'
import { fuseRanks, pieceStamp, rankPiecesByMeaning } from '../shared/documentMeaning'
import { DOCUMENT_PREFIX, EMBEDDING_MODEL, QUERY_PREFIX, readEmbeddings, roomBeside } from '../shared/semantic'
import { boundedText, isObject } from '../shared/validate'
import { replyInProgress } from './chat'
import { documentIndex } from './projectDocuments'
import { embed, memoryNow } from './semanticSearch'
import { getSettings } from './store'
import { currentKey, fileText, isLocked } from './storage/dataKey'
import { openJson } from './storage/sealing'

/** The numbers of the pieces of one project, with the fingerprint of the pieces they were made from. */
type Entry = { stamp: string; vectors: number[][] }

/** The numbers in memory, read from disk the first time. */
let known: Record<string, Entry> | null = null

/** How long a reply waits for the numbers of its question before it goes on with the words alone. */
const DURING_REPLY_MS = 8000

/** One pass builds at a time. */
let building = false

/** @returns the file next to the chats; a test copy has its own folder */
const numbersFile = (): string => join(app.getPath('userData'), 'document-embeddings.json')

/** @returns the numbers of every project, read from disk once; an unreadable file counts as empty */
function current(): Record<string, Entry> {
  if (known) return known
  // ! Locked chats cannot open the file: nothing is kept in memory, so the numbers are read after the unlock.
  if (isLocked()) return {}
  known = {}
  try {
    // ! Encrypted with the chats when encryption is on: the numbers of a contract say a lot about it.
    const opened = openJson(readFileSync(numbersFile(), 'utf8'), currentKey())
    const saved = opened.ok ? opened.value : null
    if (isObject(saved)) {
      for (const [id, entry] of Object.entries(saved)) {
        const vectors =
          isObject(entry) && Array.isArray(entry.vectors) ? readEmbeddings(entry.vectors, entry.vectors.length) : null
        if (isObject(entry) && vectors && boundedText(entry.stamp, 64))
          known[id] = { stamp: boundedText(entry.stamp, 64), vectors }
      }
    }
  } catch {
    /* No file yet: the first calm pass makes it. */
  }
  return known
}

/** Writes the numbers through a temporary file. A failure only means they are made again later. */
function save(): void {
  try {
    const target = numbersFile()
    writeFileSync(`${target}.tmp`, fileText(current()))
    renameSync(`${target}.tmp`, target)
  } catch {
    /* Not worth stopping anything for. */
  }
}

/**
 * Whether the small model may be used now: the model stays on this computer, Ollama is here too, and
 * there is room beside the models in memory, so the chat model keeps its place.
 *
 * @param root - the address of Ollama
 * @returns true when there is room
 */
async function roomNow(root: string): Promise<boolean> {
  try {
    const { loaded, embedder } = await memoryNow(root)
    return roomBeside(loaded, embedder, totalmem())
  } catch {
    return false
  }
}

/**
 * Makes the numbers of the projects whose documents are new or changed, and forgets the projects that are
 * gone. It does not download the small model and does nothing while a reply is being written.
 *
 * @returns nothing
 */
export async function refreshDocumentMeaning(): Promise<void> {
  if (building || replyInProgress() || isLocked()) return
  const settings = getSettings()
  if (settings.provider === 'openai' || externalService(settings, EMBEDDING_MODEL)) return
  const root = settings.ollamaUrl.replace(/\/+$/, '')
  if (!isLocalOllama(root)) return
  const projects = settings.quaderni.map((project) => project.id)
  const numbers = current()
  let changed = false
  for (const id of Object.keys(numbers))
    if (!projects.includes(id)) {
      delete numbers[id]
      changed = true
    }
  building = true
  try {
    outer: for (const id of projects) {
      const pieces = documentIndex(id).pieces
      const stamp = pieceStamp(pieces.map((piece) => piece.text))
      if (!pieces.length && numbers[id]) {
        delete numbers[id]
        changed = true
      }
      if (!pieces.length || numbers[id]?.stamp === stamp) continue
      if (!(await roomNow(root))) break
      const vectors: number[][] = []
      for (let from = 0; from < pieces.length; from += SEMANTIC_BATCH) {
        // A reply started: keep what is done and stop, so the chat model is not pushed out.
        if (replyInProgress()) break outer
        const batch = pieces.slice(from, from + SEMANTIC_BATCH).map((piece) => DOCUMENT_PREFIX + piece.text)
        const made = await embed(root, batch)
        if (!made) break outer
        vectors.push(...made)
      }
      numbers[id] = { stamp, vectors }
      changed = true
    }
  } finally {
    building = false
    if (changed) save()
  }
}

/**
 * The pieces of a project's documents that are about the question, found by meaning, for the model's search
 * while a reply is being written. Only when the numbers are already made and still match the documents
 * (nothing is rebuilt during a reply) and the small model fits in memory: otherwise none, and the words alone run.
 *
 * @param projectId - the project of the chat
 * @param query - what the model asked, already checked
 * @returns positions in the project's pieces, best first, or none
 */
export async function documentMeaningFor(projectId: string, query: string): Promise<number[]> {
  const settings = getSettings()
  if (!query || isLocked() || settings.provider === 'openai' || externalService(settings, EMBEDDING_MODEL)) return []
  const root = settings.ollamaUrl.replace(/\/+$/, '')
  // ! The room is measured on this computer's memory: with Ollama elsewhere it cannot be known.
  if (!isLocalOllama(root)) return []
  const entry = current()[projectId]
  const pieces = documentIndex(projectId).pieces
  if (!entry || entry.stamp !== pieceStamp(pieces.map((piece) => piece.text))) return []
  if (!(await roomNow(root))) return []
  const asked = await embed(root, [QUERY_PREFIX + query], DURING_REPLY_MS)
  return asked ? rankPiecesByMeaning(asked[0], entry.vectors) : []
}

/**
 * Words and meaning together: the positions of the best pieces.
 *
 * @param projectId - the project of the chat
 * @param query - what the model asked
 * @param byWords - the positions the words found
 * @returns the joined list; the words alone when meaning is not available
 */
export async function withMeaning(projectId: string, query: string, byWords: number[]): Promise<number[]> {
  const byMeaning = await documentMeaningFor(projectId, query)
  return byMeaning.length ? fuseRanks(byWords, byMeaning) : byWords
}

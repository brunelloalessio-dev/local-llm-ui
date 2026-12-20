// Search by meaning: the chats are turned into numbers by a small model of Ollama on this computer.
import { app } from 'electron'
import { ipcMain } from 'electron'
import { readFileSync, renameSync, rmSync, writeFileSync } from 'fs'
import { join } from 'path'
import { totalmem } from 'os'
import { SEMANTIC_BATCH, SEMANTIC_QUERY_MAX } from '../shared/limits'
import { externalService } from '../shared/modelLocation'
import { isLocalOllama } from '../shared/download'
import {
  chatEmbeddingText,
  DOCUMENT_PREFIX,
  EMBEDDING_MODEL,
  meaningIndexWork,
  QUERY_PREFIX,
  rankByMeaning,
  readEmbeddings,
  roomBeside
} from '../shared/semantic'
import { boundedText, isObject } from '../shared/validate'
import { replyInProgress } from './chat'
import { getSettings, sortedConversations } from './store'
import { currentKey, fileText, isLocked } from './storage/dataKey'
import { openJson } from './storage/sealing'

/** What the window gets back: the ids of the chats, or why there is nothing. */
export type MeaningResult = { ids: string[] } | { off: 'missing-model' | 'not-here' | 'failed' }

/** The numbers of each chat, with the moment of the chat they were made from. */
type Index = Record<string, { updatedAt: number; vector: number[] }>

/** The index in memory, read from disk the first time. */
let index: Index | null = null

/** One search at a time builds the index: a second one waits for the first. */
let building: Promise<boolean> | null = null

/** @returns the file next to the chats; a test copy has its own folder */
const indexFile = (): string => join(app.getPath('userData'), 'embeddings.json')

/** @returns the index, read from disk once; an unreadable file counts as empty */
function current(): Index {
  if (index) return index
  index = {}
  try {
    // ! With encryption on the index is encrypted too: the numbers of a chat say a lot about its text.
    const opened = openJson(readFileSync(indexFile(), 'utf8'), currentKey())
    const saved = opened.ok ? opened.value : null
    if (isObject(saved)) {
      for (const [id, entry] of Object.entries(saved)) {
        const vectors = isObject(entry) ? readEmbeddings([entry.vector], 1) : null
        if (isObject(entry) && vectors && typeof entry.updatedAt === 'number')
          index[id] = { updatedAt: entry.updatedAt, vector: vectors[0] }
      }
    }
  } catch {
    /* No file yet: the first search makes it. */
  }
  return index
}

/** Writes the index through a temporary file. A failure only means it is made again next time. */
function save(): void {
  try {
    const target = indexFile()
    writeFileSync(`${target}.tmp`, fileText(current()))
    renameSync(`${target}.tmp`, target)
  } catch {
    /* Not worth stopping a search for. */
  }
}

/**
 * Asks Ollama for the numbers of some texts.
 *
 * @param root - the address of Ollama
 * @param texts - what to turn into numbers
 * @param timeoutMs - how long to wait for the server
 * @returns one list per text, or null if the server does not answer as expected
 */
export async function embed(root: string, texts: string[], timeoutMs = 120_000): Promise<number[][] | null> {
  try {
    // `keep_alive: 0` frees the small model at once: the chat model must not lose its place in memory.
    const response = await fetch(`${root}/api/embed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: EMBEDDING_MODEL, input: texts, keep_alive: 0 }),
      signal: AbortSignal.timeout(timeoutMs)
    })
    if (!response.ok) return null
    const body: unknown = await response.json()
    return isObject(body) ? readEmbeddings(body.embeddings, texts.length) : null
  } catch {
    return null
  }
}

/**
 * Makes the numbers of the chats that have none or have changed, and forgets the chats that are gone.
 *
 * @param root - the address of Ollama
 * @returns false if the server could not make them
 */
async function bringIndexUpToDate(root: string): Promise<boolean> {
  const chats = sortedConversations().filter((chat) => !chat.temporary)
  const known = current()
  for (const id of Object.keys(known)) if (!chats.some((chat) => chat.id === id)) delete known[id]
  const stale = chats
    .filter((chat) => known[chat.id]?.updatedAt !== chat.updatedAt)
    .map((chat) => ({ chat, text: chatEmbeddingText(chat) }))
    .filter((item) => item.text)
  for (let from = 0; from < stale.length; from += SEMANTIC_BATCH) {
    // A reply started: keep what is already done and stop, so the chat model is not pushed out.
    if (replyInProgress()) {
      save()
      return false
    }
    const batch = stale.slice(from, from + SEMANTIC_BATCH)
    const vectors = await embed(
      root,
      batch.map((item) => DOCUMENT_PREFIX + item.text)
    )
    if (!vectors) {
      // What was made before the failure is kept.
      save()
      return false
    }
    batch.forEach((item, at) => {
      known[item.chat.id] = { updatedAt: item.chat.updatedAt, vector: vectors[at] }
    })
  }
  save()
  return true
}

/**
 * The chats that are about what was asked, found by meaning and not by words.
 * Only with Ollama on this computer and its small embedding model installed: nothing is downloaded here.
 *
 * @param query - what to look for
 * @returns the chat ids, best first, or why it cannot be done
 */
export async function searchByMeaning(query: unknown): Promise<MeaningResult> {
  const text = boundedText(query, SEMANTIC_QUERY_MAX).trim()
  const settings = getSettings()
  if (!text || settings.provider === 'openai' || externalService(settings, EMBEDDING_MODEL)) return { off: 'not-here' }
  // A reply is being written: loading another model now could push the chat model out of memory.
  if (replyInProgress()) return { off: 'failed' }
  const root = settings.ollamaUrl.replace(/\/+$/, '')
  try {
    const tags = await fetch(`${root}/api/tags`, { signal: AbortSignal.timeout(2500) })
    const body: unknown = tags.ok ? await tags.json() : null
    const models = isObject(body) && Array.isArray(body.models) ? body.models : []
    const installed = models.some(
      (model) => isObject(model) && String(model.name ?? model.model ?? '').startsWith(EMBEDDING_MODEL)
    )
    if (!installed) return { off: 'missing-model' }
  } catch {
    return { off: 'failed' }
  }
  building ??= bringIndexUpToDate(root).finally(() => {
    building = null
  })
  const ready = await building
  if (!ready) return { off: 'failed' }
  const asked = await embed(root, [QUERY_PREFIX + text])
  if (!asked) return { off: 'failed' }
  const known = current()
  return {
    ids: rankByMeaning(
      asked[0],
      Object.entries(known).map(([id, entry]) => ({ id, vector: entry.vector }))
    )
  }
}

/**
 * The bytes of the models Ollama holds in memory, and of the embedding model on disk (0 when it is not installed).
 *
 * @param root - the address of Ollama
 * @returns the two sizes
 */
export async function memoryNow(root: string): Promise<{ loaded: number; embedder: number }> {
  /** Reads the list of one Ollama endpoint (`/api/ps`, `/api/tags`). */
  const read = async (path: string): Promise<unknown[]> => {
    const response = await fetch(`${root}${path}`, { signal: AbortSignal.timeout(2500) })
    const body: unknown = response.ok ? await response.json() : null
    return isObject(body) && Array.isArray(body.models) ? body.models : []
  }
  const [running, installed] = await Promise.all([read('/api/ps'), read('/api/tags')])
  /** Name of a model entry, or an empty string. */
  const nameOf = (model: unknown) => (isObject(model) ? String(model.name ?? model.model ?? '') : '')
  /** A numeric field of a model entry, or 0. */
  const sizeOf = (model: unknown, key: string) => (isObject(model) && typeof model[key] === 'number' ? model[key] : 0)
  const loaded = running.reduce<number>((sum, model) => sum + (sizeOf(model, 'size_vram') || sizeOf(model, 'size')), 0)
  const embedder = installed.find((model) => nameOf(model).startsWith(EMBEDDING_MODEL))
  return { loaded, embedder: sizeOf(embedder, 'size') }
}

/**
 * The chats found by meaning while a reply is being written, for the model's search in past chats.
 * Only when the numbers of the chats are already made (nothing is rebuilt during a reply) and the small
 * model fits in memory beside the ones loaded: the chat model must keep its place. Otherwise none.
 *
 * @param query - what the model asked, already checked
 * @returns the chat ids, best first, or none
 */
export async function meaningDuringReply(query: string): Promise<string[]> {
  const settings = getSettings()
  if (!query || settings.provider === 'openai' || externalService(settings, EMBEDDING_MODEL)) return []
  const known = current()
  if (building || !Object.keys(known).length) return []
  const root = settings.ollamaUrl.replace(/\/+$/, '')
  // ! The room is measured on this computer's memory: with Ollama elsewhere it cannot be known.
  if (!isLocalOllama(root)) return []
  try {
    const { loaded, embedder } = await memoryNow(root)
    if (!roomBeside(loaded, embedder, totalmem())) return []
  } catch {
    return []
  }
  const asked = await embed(root, [QUERY_PREFIX + query])
  if (!asked) return []
  return rankByMeaning(
    asked[0],
    Object.entries(known).map(([id, entry]) => ({ id, vector: entry.vector }))
  )
}

/**
 * Forgets every number, so they are made again, with the documents attached to old chats too.
 * Nothing is asked of the model now: the next search, or the idle refresh, makes them.
 *
 * @returns false when the index is being made right now
 */
function forgetMeaningIndex(): boolean {
  if (building) return false
  index = {}
  try {
    rmSync(indexFile(), { force: true })
  } catch {
    /* The file is made again next time anyway. */
  }
  return true
}

/**
 * Takes one chat out of the index, on disk too, so its numbers do not outlive the chat.
 *
 * @param id - the chat that was erased
 */
export function forgetChatMeaning(id: string): void {
  // ! An index being made works on its own copy and would write the chat back: it is cleaned when it ends.
  if (building)
    void building.then(
      () => forgetChatMeaning(id),
      () => forgetChatMeaning(id)
    )
  if (!(id in current())) return
  delete current()[id]
  save()
}

/**
 * Brings the index up to date while nothing is being written. It does not download the small model,
 * and it does not start when that model would not fit beside what is already in memory. With the
 * phrase missing nothing is written. Ollama on another computer is left alone: its free memory
 * cannot be known from here.
 *
 * @returns nothing
 */
export async function refreshMeaningIndex(): Promise<void> {
  if (replyInProgress() || isLocked() || building) return
  const settings = getSettings()
  if (settings.provider === 'openai' || externalService(settings, EMBEDDING_MODEL)) return
  const root = settings.ollamaUrl.replace(/\/+$/, '')
  if (!isLocalOllama(root)) return
  const chats = sortedConversations().filter((chat) => !chat.temporary)
  const known = current()
  const work = meaningIndexWork(
    chats.map((chat) => ({ id: chat.id, updatedAt: chat.updatedAt, text: chatEmbeddingText(chat) })),
    Object.entries(known).map(([id, entry]) => ({ id, updatedAt: entry.updatedAt }))
  )
  if (!work.embed.length && !work.drop.length) return
  if (work.embed.length) {
    try {
      const { loaded, embedder } = await memoryNow(root)
      if (replyInProgress() || !roomBeside(loaded, embedder, totalmem())) return
    } catch {
      return
    }
  }
  // A search started in the meantime shares this pass: one build at a time.
  building ??= bringIndexUpToDate(root).finally(() => {
    building = null
  })
  await building
}

// ! Window only: it deletes a file of this computer, so it is not in `operations.ts`.
ipcMain.handle('search:reindex', () => forgetMeaningIndex())

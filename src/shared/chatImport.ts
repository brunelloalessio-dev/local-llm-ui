// Reads the chats a person exported from another service, so they can come into Fioca. Pure: the zip and the
// disk are handled in the window's code. Two formats are known: ChatGPT (`conversations.json` with a tree of
// messages per chat) and Claude (`conversations.json` with a flat list per chat).
import { BACKUP_CHATS_MAX, BACKUP_MESSAGES_MAX, CHAT_IMPORT_MESSAGE_CHARS } from './limits'
import { cutText, isObject, isText, oneLine } from './validate'

/** Where the chats come from. */
export type ImportSource = 'chatgpt' | 'claude'

/** One message of an imported chat: only who said it, what, and when when the export says it. */
export type ImportedMessage = { role: 'user' | 'assistant'; content: string; at?: number }

/** One chat read from an export. */
export type ImportedChat = {
  /** The id the other service gave it, to recognise it if the same export is imported twice. */
  sourceId: string
  title: string
  createdAt: number
  updatedAt: number
  messages: ImportedMessage[]
}

/** What the window gets back. */
export type ChatImportResult = {
  ok: boolean
  canceled?: boolean
  source?: ImportSource
  /** Chats added. */
  added?: number
  /** Chats that were already there from an earlier import. */
  already?: number
  /** Chats older than the days Fioca keeps chats: they stay out. */
  expired?: number
  /** The days Fioca keeps chats, for the line about the ones left out. */
  days?: number
  error?: string
}

/**
 * A moment from an export: seconds (ChatGPT) or an ISO date (Claude).
 *
 * @param value - what the export holds
 * @param seconds - whether a number is in seconds rather than milliseconds
 * @returns milliseconds since 1970, or undefined when it is not a moment
 */
function moment(value: unknown, seconds: boolean): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0)
    return Math.round(seconds ? value * 1000 : value)
  if (isText(value)) {
    const parsed = Date.parse(value)
    return Number.isFinite(parsed) ? parsed : undefined
  }
  return undefined
}

/**
 * The text of a ChatGPT message: the parts that are text; pictures and files are left out.
 *
 * @param content - the `content` object of the message
 * @returns the text, trimmed, empty when there is none
 */
function chatGptText(content: unknown): string {
  if (!isObject(content) || !Array.isArray(content.parts)) return ''
  if (content.content_type !== 'text' && content.content_type !== 'multimodal_text') return ''
  return content.parts
    .filter((part): part is string => isText(part))
    .join('\n')
    .trim()
}

/**
 * The messages of one ChatGPT chat, along the branch that was kept on screen (from `current_node` back to the
 * first message), so an answer that was regenerated appears once.
 *
 * @param mapping - the `mapping` object: node id to its message, parent and children
 * @param current - the last node of the branch
 * @returns the messages in order
 */
function chatGptBranch(mapping: Record<string, unknown>, current: unknown): ImportedMessage[] {
  const chain: Record<string, unknown>[] = []
  const seen = new Set<string>()
  let id = isText(current) ? current : ''
  while (id && !seen.has(id) && chain.length < BACKUP_MESSAGES_MAX * 3) {
    seen.add(id)
    const node = mapping[id]
    if (!isObject(node)) break
    chain.push(node)
    id = isText(node.parent) ? node.parent : ''
  }
  const messages: ImportedMessage[] = []
  for (const node of chain.reverse()) {
    const message = node.message
    if (!isObject(message) || !isObject(message.author)) continue
    const role = message.author.role
    if (role !== 'user' && role !== 'assistant') continue
    if (isObject(message.metadata) && message.metadata.is_visually_hidden_from_conversation === true) continue
    const content = chatGptText(message.content)
    if (!content) continue
    messages.push({ role, content: cutText(content, CHAT_IMPORT_MESSAGE_CHARS), at: moment(message.create_time, true) })
  }
  return messages.slice(0, BACKUP_MESSAGES_MAX)
}

/**
 * Reads a ChatGPT export (the parsed `conversations.json`).
 *
 * @param json - the parsed file
 * @returns the chats that have at least one message
 */
export function readChatGpt(json: unknown): ImportedChat[] {
  if (!Array.isArray(json)) return []
  const chats: ImportedChat[] = []
  for (const row of json.slice(0, BACKUP_CHATS_MAX)) {
    if (!isObject(row) || !isObject(row.mapping)) continue
    const messages = chatGptBranch(row.mapping, row.current_node)
    if (!messages.length) continue
    const createdAt = moment(row.create_time, true) ?? messages[0].at ?? Date.now()
    const id = isText(row.conversation_id) ? row.conversation_id : String(row.id ?? '')
    chats.push({
      sourceId: cutText(id || `${createdAt}-${chats.length}`, 100),
      title: oneLine(row.title, 80) || messages[0].content.slice(0, 60),
      createdAt,
      updatedAt: moment(row.update_time, true) ?? messages.at(-1)?.at ?? createdAt,
      messages
    })
  }
  return chats
}

/**
 * Reads a Claude export (the parsed `conversations.json`).
 *
 * @param json - the parsed file
 * @returns the chats that have at least one message
 */
export function readClaude(json: unknown): ImportedChat[] {
  if (!Array.isArray(json)) return []
  const chats: ImportedChat[] = []
  for (const row of json.slice(0, BACKUP_CHATS_MAX)) {
    if (!isObject(row) || !Array.isArray(row.chat_messages)) continue
    const messages: ImportedMessage[] = []
    for (const item of row.chat_messages) {
      if (!isObject(item)) continue
      const role = item.sender === 'human' ? 'user' : item.sender === 'assistant' ? 'assistant' : null
      if (!role) continue
      const blocks = Array.isArray(item.content)
        ? item.content
            .map((block) => (isObject(block) && block.type === 'text' && isText(block.text) ? block.text : ''))
            .filter(Boolean)
            .join('\n')
        : ''
      const content = (blocks || (isText(item.text) ? item.text : '')).trim()
      if (content)
        messages.push({
          role,
          content: cutText(content, CHAT_IMPORT_MESSAGE_CHARS),
          at: moment(item.created_at, false)
        })
    }
    if (!messages.length) continue
    const createdAt = moment(row.created_at, false) ?? messages[0].at ?? Date.now()
    chats.push({
      sourceId: cutText(isText(row.uuid) && row.uuid ? row.uuid : `${createdAt}-${chats.length}`, 100),
      title: oneLine(row.name, 80) || messages[0].content.slice(0, 60),
      createdAt,
      updatedAt: moment(row.updated_at, false) ?? messages.at(-1)?.at ?? createdAt,
      messages: messages.slice(0, BACKUP_MESSAGES_MAX)
    })
  }
  return chats
}

/**
 * Tells which service a `conversations.json` comes from, by the shape of its first chat.
 *
 * @param json - the parsed file
 * @returns the source, or null when it is neither
 */
export function importSourceOf(json: unknown): ImportSource | null {
  const first = Array.isArray(json) ? json[0] : null
  if (!isObject(first)) return null
  if (isObject(first.mapping)) return 'chatgpt'
  if (Array.isArray(first.chat_messages)) return 'claude'
  return null
}

/**
 * Reads the parsed `conversations.json` files of an export, whichever service made it.
 * ChatGPT may split a long history in several files (`conversations-000.json`…).
 *
 * @param files - the parsed files
 * @returns the source found and every chat, or null when no file is a known export
 */
export function readExport(files: unknown[]): { source: ImportSource; chats: ImportedChat[] } | null {
  const source = files.map(importSourceOf).find((found) => found !== null) ?? null
  if (!source) return null
  const read = source === 'chatgpt' ? readChatGpt : readClaude
  return { source, chats: files.flatMap((file) => read(file)) }
}

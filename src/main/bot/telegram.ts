import { externalDestination } from '../computerFiles'
import { replyInProgress, startChat } from '../chat'
import { recordError } from '../errorLog'
import { ollamaStatus } from '../ollama'
import { publish } from '../eventStream'
import { computerTexts } from '../language'
import { createConversation, getConversation, getSettings, saveConversation, sortedConversations } from '../store'
import { isAllowed, splitReply } from '../../shared/telegram'
import { oneLine } from '../../shared/validate'
import type { Conversation } from '../../shared/types'
import { readVoiceNote } from '../audioText'
import type { ReadAttachment } from '../receivedFile'
import { fileOf, readTelegramFile, readTelegramVoice, type TelegramAttachments } from './telegramFiles'

/** What of a Telegram update this bot reads: a private message, a text, a photo or a file. */
type TelegramMessage = TelegramAttachments & {
  caption?: string
  /** Where a forwarded message comes from; only whether it is there matters. */
  forward_origin?: unknown
  date?: number
  text?: string
  chat?: { id?: number; type?: string }
  from?: { id?: number; first_name?: string; is_bot?: boolean }
}

/** One item of `getUpdates`. */
export type TelegramUpdate = { update_id: number; message?: TelegramMessage }

/** What the bot asks of Telegram, so a test can stand in for it. */
export type TelegramApi = {
  /** Sends a text to a chat. */
  send: (chatId: number, text: string) => Promise<void>
  /** Shows «writing…» in a chat. */
  typing: (chatId: number) => Promise<void>
  /** The bytes of a file sent to the bot. */
  download?: (fileId: string) => Promise<Uint8Array>
}

/** A message older than this is not answered: the computer may have been off for hours. */
const STALE_MS = 10 * 60_000
/** The wait of a long poll, in seconds. */
const POLL_SECONDS = 25

/**
 * The chat of one Telegram id, made when it writes for the first time.
 * ! No web: what is written here already passes through Telegram, and a page read for it could carry orders.
 *
 * @param telegramId - the id of the sender
 * @param name - the first name on Telegram, for the title
 * @returns the chat
 */
function chatFor(telegramId: string, name: string): Conversation {
  const found = sortedConversations().find((chat) => chat.telegramId === telegramId)
  if (found) return found
  const chat = createConversation({ attiva: false })
  chat.title = computerTexts().telegram.chatTitle(oneLine(name, 40))
  chat.webSearch = false
  chat.telegramId = telegramId
  saveConversation(chat)
  return chat
}

/**
 * Asks the model and returns the answer, as a normal chat message that nobody has to be in front of.
 *
 * @param chat - where to write
 * @param text - what the person wrote
 * @param attached - the photo or document of the message
 * @returns the answer, or null if the model gave none
 */
async function answerInChat(chat: Conversation, text: string, attached: ReadAttachment = {}): Promise<string | null> {
  const assistantId = crypto.randomUUID()
  await startChat(
    publish,
    {
      conversationId: chat.id,
      userId: crypto.randomUUID(),
      assistantId,
      text,
      ...attached,
      mode: 'chat',
      model: chat.model,
      webSearch: false,
      unattended: true,
      telegram: true
    },
    // The window must not jump to this chat: someone may be writing in it.
    { automatico: true }
  )
  const message = getConversation(chat.id)?.messages.find((item) => item.id === assistantId)
  return message && !message.error && message.content.trim() ? message.content : null
}

/**
 * One line on how the computer is: whether the model answers and whether it is busy.
 * ! Nothing from the chats: the line says only if it is on, which model is loaded and if it is busy.
 *
 * @returns the text to send
 */
async function statusLine(): Promise<string> {
  const words = computerTexts().telegram
  const status = await ollamaStatus(getSettings()).catch(() => null)
  if (!status?.online) return words.statusOff
  return words.statusOn(status.loaded[0] ?? '', Boolean(replyInProgress()))
}

/**
 * Reads a voice note. One spoken to the bot is a question; one of somebody else, forwarded, or a sound file is not:
 * only its words go back, without the model.
 *
 * @param message - the message with the voice note
 * @param api - how to get the file
 * @param listen - the reader
 * @returns what to ask the model, or what to answer at once
 */
async function heard(
  message: TelegramMessage,
  api: TelegramApi,
  listen: typeof readVoiceNote
): Promise<{ ask: string } | { say: string }> {
  const { telegram: words, sent, allegati } = computerTexts()
  const file = message.voice ?? message.audio
  if (!file || !api.download) return { say: words.noDownload }
  const read = await readTelegramVoice(file, api.download, listen, allegati.voiceNotes.locale).catch(() => null)
  if (!read) return { say: words.noDownload }
  if (read === 'tooBig') return { say: words.tooBig }
  if ('error' in read) return { say: sent.voiceProblems[read.error] }
  const text = read.text.trim()
  if (!text) return { say: sent.silence }
  return message.voice && !message.forward_origin ? { ask: text } : { say: text }
}

/**
 * Handles one update: only a private message from an allowed id gets an answer.
 * ! Anyone else is ignored without a word, so the bot does not tell strangers that it exists.
 *
 * @param update - what Telegram sent
 * @param api - how to answer
 * @param now - the current moment, in milliseconds
 * @param answer - how the model answers; the real one unless a test replaces it
 * @param listen - how a voice note is read; the real one unless a test replaces it
 * @returns resolves when the answer is sent
 */
export async function handleUpdate(
  update: TelegramUpdate,
  api: TelegramApi,
  now = Date.now(),
  answer: typeof answerInChat = answerInChat,
  listen: typeof readVoiceNote = readVoiceNote
): Promise<void> {
  const message = update.message
  const senderId = message?.from?.id
  const chatId = message?.chat?.id
  const found = message ? fileOf(message) : null
  let text = (message?.text ?? message?.caption)?.trim() ?? ''
  const spoken = Boolean(message?.voice?.file_id || message?.audio?.file_id)
  if (!message || (!text && !found && !spoken) || senderId === undefined || chatId === undefined) return
  if (message.chat?.type !== 'private' || message.from?.is_bot) return
  if (!isAllowed(getSettings().telegramUsers, senderId)) return
  if (message.date && now - message.date * 1000 > STALE_MS) return

  const words = computerTexts().telegram
  if (text === '/start') return api.send(chatId, words.hello)
  if (text === '/nuova') {
    const old = sortedConversations().find((chat) => chat.telegramId === String(senderId))
    if (old) {
      delete old.telegramId
      saveConversation(old)
    }
    return api.send(chatId, words.newChat)
  }
  if (text === '/stato') return api.send(chatId, await statusLine())
  if (text === '/ultima') {
    const mine = sortedConversations().find((chat) => chat.telegramId === String(senderId))
    const last = mine?.messages.filter((item) => item.role === 'assistant' && !item.error && item.content.trim()).at(-1)
    if (!last) return api.send(chatId, words.noLast)
    for (const piece of splitReply(last.content)) await api.send(chatId, piece)
    return
  }
  if (spoken) {
    const voice = await heard(message, api, listen)
    if ('say' in voice) {
      for (const piece of splitReply(voice.say)) await api.send(chatId, piece)
      return
    }
    // What is written with it goes first: «translate this», and then the voice.
    text = text ? `${text}\n\n${voice.ask}` : voice.ask
  }
  if (replyInProgress()) return api.send(chatId, words.busy)
  const chat = chatFor(String(senderId), message.from?.first_name ?? '')
  // ! The model of this very chat must stay here: Telegram already sees the text, a cloud model would be a second stop.
  if (await externalDestination(chat.model)) return api.send(chatId, words.notHere)
  // ! Looked at again after the wait: a reply started meanwhile would be stopped by this one.
  if (replyInProgress()) return api.send(chatId, words.busy)
  const typing = setInterval(() => void api.typing(chatId).catch(() => {}), 4000)
  void api.typing(chatId).catch(() => {})
  try {
    let attached: ReadAttachment = {}
    if (found) {
      const read = api.download ? await readTelegramFile(found, api.download).catch(() => null) : null
      if (!read || typeof read === 'string') return void (await api.send(chatId, words[read ?? 'noDownload']))
      attached = read
      text ||= read.images ? words.askPhoto : words.askDocument
    }
    const reply = await answer(chat, text, attached)
    for (const piece of splitReply(reply ?? words.failed)) await api.send(chatId, piece)
  } finally {
    clearInterval(typing)
  }
}

/**
 * The calls to Telegram's server for one token.
 *
 * @param token - the bot token
 * @param base - the server address; a test points it somewhere else
 * @returns the functions to send, to show «writing…» and to wait for new messages
 */
export function telegramApi(token: string, base = process.env.LUME_TELEGRAM_API || 'https://api.telegram.org') {
  /** One call; the token is in the address, so an error never repeats it. */
  const call = async (
    method: string,
    body: object,
    signal?: AbortSignal
  ): Promise<{ ok: boolean; result?: unknown }> => {
    const response = await fetch(`${base}/bot${token}/${method}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal
    })
    if (!response.ok) throw new Error(`Telegram ${response.status}`)
    return (await response.json()) as { ok: boolean; result?: unknown }
  }
  return {
    send: async (chatId: number, text: string) => void (await call('sendMessage', { chat_id: chatId, text })),
    typing: async (chatId: number) => void (await call('sendChatAction', { chat_id: chatId, action: 'typing' })),
    download: async (fileId: string): Promise<Uint8Array> => {
      const reply = await call('getFile', { file_id: fileId }, AbortSignal.timeout(60_000))
      const path = (reply.result as { file_path?: unknown } | undefined)?.file_path
      // ! The path goes into an address with the token: only plain names, never out of the folder.
      if (typeof path !== 'string' || !/^[\w./-]+$/.test(path) || path.includes('..')) throw new Error('Telegram file')
      const response = await fetch(`${base}/file/bot${token}/${path}`, { signal: AbortSignal.timeout(60_000) })
      if (!response.ok) throw new Error(`Telegram ${response.status}`)
      return new Uint8Array(await response.arrayBuffer())
    },
    updates: async (offset: number, signal: AbortSignal): Promise<TelegramUpdate[]> => {
      const reply = await call('getUpdates', { offset, timeout: POLL_SECONDS, allowed_updates: ['message'] }, signal)
      return Array.isArray(reply.result) ? (reply.result as TelegramUpdate[]) : []
    }
  }
}

/** The wait between two checks while the bot is off or fails, in milliseconds. */
const IDLE_MS = 5000

/**
 * Starts the bot's loop. It reads the settings at every turn, so the switch and the token apply at
 * once and nothing opens while it is off. Nothing is awaited by the caller.
 */
export function startTelegram(): void {
  let offset = 0
  let lastToken = ''
  let failures = 0
  void (async () => {
    for (;;) {
      const { telegramOn, telegramToken, telegramUsers } = getSettings()
      if (!telegramOn || !telegramToken || !telegramUsers) {
        offset = 0
        await new Promise((resolve) => setTimeout(resolve, IDLE_MS))
        continue
      }
      // A new token is a new bot: its numbers start again.
      if (telegramToken !== lastToken) {
        lastToken = telegramToken
        offset = 0
      }
      const api = telegramApi(telegramToken)
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), (POLL_SECONDS + 10) * 1000)
      try {
        const updates = await api.updates(offset, controller.signal)
        clearTimeout(timer)
        for (const update of updates) {
          offset = Math.max(offset, update.update_id + 1)
          await handleUpdate(update, api).catch((error) =>
            recordError('telegram', error instanceof Error ? error.message : String(error))
          )
        }
        failures = 0
      } catch (error) {
        if (!controller.signal.aborted) recordError('telegram', error instanceof Error ? error.message : String(error))
        failures += 1
        await new Promise((resolve) => setTimeout(resolve, Math.min(60_000, IDLE_MS * failures)))
      } finally {
        clearTimeout(timer)
      }
    }
  })()
}

import { attachmentsOf } from '../../../../shared/attachments'
import type { Conversation, UiMessage } from '../../../../shared/types'
import { siteOf } from '../../../../shared/workSummary'

/**
 * Says which buttons each message gets: only the last user message can be edited and only
 * a closing answer can be redone, never while the model is working.
 *
 * @param messages the chat
 * @param busy true while the model is working
 * @returns every message with canEdit and canRetry
 */
export function messaggiConAzioni(messages: UiMessage[], busy: boolean) {
  let ultimoUtente = -1
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    if (messages[i].role === 'user') {
      ultimoUtente = i
      break
    }
  }
  return messages.map((message, index) => ({
    message,
    canEdit: !busy && message.role === 'user' && index === ultimoUtente,
    canRetry: !busy && message.role === 'assistant' && index === messages.length - 1
  }))
}

// Web addresses inside a text, stopping before spaces and closing brackets.
const URL_RE = /https?:\/\/[^\s<>)\]]+/g

/**
 * Finds which version of an answer contains the searched text, the current one first.
 *
 * @param message the answer
 * @param query the searched text, already lower case
 * @returns the version index (the number of old versions means the current one), or null
 */
export function indiceVersione(message: UiMessage, query: string): number | null {
  if (!query) return null
  const precedenti = message.versioni || []
  if (message.content.toLocaleLowerCase('it').includes(query)) return precedenti.length
  const indice = precedenti.findIndex((versione) => versione.content.toLocaleLowerCase('it').includes(query))
  return indice >= 0 ? indice : null
}

/**
 * Builds the message as it was in a given version.
 *
 * @param message the answer with its old versions
 * @param vista version index
 * @returns the current message, or a copy with the old content and no follow-ups or notes
 */
export function vistaMessaggio(message: UiMessage, vista: number): UiMessage {
  const precedenti = message.versioni || []
  if (vista >= precedenti.length) return message
  const scelta = precedenti[vista]
  if (!scelta) return message
  return {
    ...message,
    content: scelta.content,
    thinking: scelta.thinking,
    traces: scelta.traces,
    ragionato: scelta.ragionato,
    error: scelta.error,
    seguiti: undefined,
    memoria: undefined
  }
}

/**
 * Writes the chat as Markdown, to share it.
 *
 * @param conversation the chat
 * @returns title and messages; photos and documents are only named
 */
export function testoChat(conversation: Conversation): string {
  const righe = [`# ${conversation.title}`, '']
  for (const message of conversation.messages) {
    const chi = message.role === 'user' ? 'Tu' : 'Fioca'
    const extra = [
      message.image ? 'Foto allegata.' : '',
      ...attachmentsOf(message).map((doc) => `Documento: ${doc.nome}`)
    ].filter(Boolean)
    const corpo = [message.content.trim(), ...extra].filter(Boolean).join('\n\n')
    if (!corpo) continue
    righe.push(`**${chi}**`, '', corpo, '')
  }
  return righe.join('\n').trim()
}

/**
 * Collects the sources of an answer, without repeats.
 *
 * @param message the answer
 * @returns title and address of each page; without a title, the site name
 */
export function fontiMessaggio(message: UiMessage): { title: string; url: string }[] {
  const seen = new Set<string>()
  const out: { title: string; url: string }[] = []
  /**
   * Adds one source, if it is a web address not seen yet.
   *
   * @param url the address, maybe followed by punctuation
   * @param title title of the page, if known
   */
  const add = (url: string, title?: string) => {
    const clean = url.replace(/[.,;]+$/, '')
    if (!clean.startsWith('http') || seen.has(clean)) return
    seen.add(clean)
    out.push({ url: clean, title: title?.trim() || siteOf(clean) })
  }
  for (const trace of message.traces || []) {
    const listed = trace.sources || []
    for (const source of listed) add(source.url, source.title)
    // Traces without a list of sources: the addresses are picked out of their text.
    if (listed.length === 0) {
      for (const match of trace.detail.match(URL_RE) || []) add(match)
    }
  }
  return out
}

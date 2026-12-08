import { documentiDi } from '../../../../shared/allegati'
import type { Conversation, UiMessage } from '../../../../shared/types'
import { sitoDi } from '../../../../shared/siti'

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

const URL_RE = /https?:\/\/[^\s<>)\]]+/g

export function indiceVersione(message: UiMessage, query: string): number | null {
  if (!query) return null
  const precedenti = message.versioni || []
  if (message.content.toLocaleLowerCase('it').includes(query)) return precedenti.length
  const indice = precedenti.findIndex((versione) => versione.content.toLocaleLowerCase('it').includes(query))
  return indice >= 0 ? indice : null
}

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

export function testoChat(conversation: Conversation): string {
  const righe = [`# ${conversation.title}`, '']
  for (const message of conversation.messages) {
    const chi = message.role === 'user' ? 'Tu' : 'Fioca'
    const extra = [
      message.image ? 'Foto allegata.' : '',
      ...documentiDi(message).map((doc) => `Documento: ${doc.nome}`)
    ].filter(Boolean)
    const corpo = [message.content.trim(), ...extra].filter(Boolean).join('\n\n')
    if (!corpo) continue
    righe.push(`**${chi}**`, '', corpo, '')
  }
  return righe.join('\n').trim()
}

export function fontiMessaggio(message: UiMessage): { title: string; url: string }[] {
  const seen = new Set<string>()
  const out: { title: string; url: string }[] = []
  const add = (url: string, title?: string) => {
    const clean = url.replace(/[.,;]+$/, '')
    if (!clean.startsWith('http') || seen.has(clean)) return
    seen.add(clean)
    out.push({ url: clean, title: title?.trim() || sitoDi(clean) })
  }
  for (const trace of message.traces || []) {
    const listed = trace.sources || []
    for (const source of listed) add(source.url, source.title)
    if (listed.length === 0) {
      for (const match of trace.detail.match(URL_RE) || []) add(match)
    }
  }
  return out
}

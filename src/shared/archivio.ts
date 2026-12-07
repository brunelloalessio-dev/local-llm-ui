import type { Conversation, OllamaMessage } from './types'

const TESTO_PAGINA = 280

/** Accorcia il testo delle pagine già lette. La ricerca e le fonti in chat restano. */
export function compattaPagine(transcript: OllamaMessage[]): boolean {
  let changed = false
  for (const message of transcript) {
    if (message.role !== 'tool' || !message.content) continue
    let payload: { content?: unknown; title?: unknown; url?: unknown; truncated?: boolean }
    try {
      payload = JSON.parse(message.content) as typeof payload
    } catch {
      continue
    }
    if (typeof payload.content !== 'string' || payload.content.length <= TESTO_PAGINA) continue
    const nome =
      typeof payload.title === 'string' && payload.title
        ? payload.title
        : typeof payload.url === 'string' && payload.url
          ? payload.url
          : 'pagina'
    payload.content = `Testo non più nel contesto. Pagina già letta: ${nome}.`
    payload.truncated = true
    message.content = JSON.stringify(payload)
    changed = true
  }
  return changed
}

export function confrontaChat(a: Conversation, b: Conversation): number {
  const fa = a.fissata ? 1 : 0
  const fb = b.fissata ? 1 : 0
  if (fa !== fb) return fb - fa
  return b.updatedAt - a.updatedAt
}

export function conservaChat(
  conversations: Conversation[],
  activeId: string | null,
  retentionDays: number,
  now = Date.now()
): { conversations: Conversation[]; activeId: string | null } {
  const cutoff = now - retentionDays * 86_400_000
  const tenute = conversations.filter((conversation) => {
    if (conversation.fissata) return true
    const vuota = conversation.messages.length === 0
    if (vuota && conversation.id !== activeId) return false
    if (retentionDays > 0 && conversation.updatedAt < cutoff) return false
    return true
  })
  const ordinate = [...tenute].sort(confrontaChat)
  const attivo =
    activeId && ordinate.some((conversation) => conversation.id === activeId) ? activeId : (ordinate[0]?.id ?? null)
  return { conversations: ordinate, activeId: attivo }
}

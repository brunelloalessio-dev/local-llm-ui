import type { Conversation, OllamaMessage } from './types'

/** Page texts up to this many characters are left as they are. */
const TESTO_PAGINA = 280
const GIORNO = 86_400_000
/** How many days ahead to warn that a chat is about to be deleted. */
const PREAVVISO = 3
/** How many chats can be pinned to the top. */
const IN_CIMA = 2

/**
 * Shortens the text of web pages already read, to free context.
 * The search and the sources shown in the chat stay.
 *
 * @param transcript What goes to the model. ! Changed in place.
 * @returns True if something was shortened, so the chat must be saved.
 */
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

/**
 * Sort order of the chat list: pinned first, then the most recently updated.
 *
 * @returns Negative if `a` goes first, as `Array.sort` expects.
 */
export function confrontaChat(a: Conversation, b: Conversation): number {
  const fa = a.fissata ? 1 : 0
  const fb = b.fissata ? 1 : 0
  if (fa !== fb) return fb - fa
  return b.updatedAt - a.updatedAt
}

/**
 * Applies the retention rules: drops expired and empty chats and sorts the rest.
 * Pinned chats are never dropped.
 *
 * @param conversations All the saved chats.
 * @param activeId The open chat, kept even while empty.
 * @param retentionDays Days since the last update; 0 keeps chats forever.
 * @param now Current time, passed in by the tests.
 * @returns The chats to keep and which one to show.
 */
export function conservaChat(
  conversations: Conversation[],
  activeId: string | null,
  retentionDays: number,
  now = Date.now()
): { conversations: Conversation[]; activeId: string | null } {
  const cutoff = now - retentionDays * GIORNO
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

export type InScadenza = {
  /** The expiring chat. */
  chat: Conversation
  /** Calendar days left. 0: from today, at the next start of Fioca. */
  giorni: number
}

/**
 * The chats with messages that `conservaChat` will remove within a few days, closest first.
 * It includes the ones already past due: they disappear only when Fioca is opened again.
 *
 * @param conversations All the chats.
 * @param retentionDays The retention setting; 0 or less means nothing expires.
 * @param now Current time, passed in by the tests.
 * @returns Each expiring chat with the days it has left.
 */
export function inScadenza(conversations: Conversation[], retentionDays: number, now = Date.now()): InScadenza[] {
  if (retentionDays <= 0) return []
  // With very few days the warning must not come back as soon as one stops writing.
  const preavviso = Math.min(PREAVVISO, retentionDays - 1)
  /** Start of the day of a timestamp, so that calendar days are compared. */
  const mezzanotte = (quando: number) => new Date(quando).setHours(0, 0, 0, 0)
  return conversations
    .filter((chat) => !chat.fissata && chat.messages.length > 0)
    .sort((a, b) => a.updatedAt - b.updatedAt)
    .map((chat) => {
      const scade = mezzanotte(chat.updatedAt + retentionDays * GIORNO)
      // Rounded: when the clocks change a day does not last 24 hours.
      return { chat, giorni: Math.max(0, Math.round((scade - mezzanotte(now)) / GIORNO)) }
    })
    .filter((voce) => voce.giorni <= preavviso)
}

/**
 * Marks a chat as already warned about. It changes if something happens in the chat:
 * when it expires again, the warning comes back.
 *
 * @example segnoScadenza(chat) // 'a1b2:1765000000000'
 */
export function segnoScadenza(chat: Conversation): string {
  return `${chat.id}:${chat.updatedAt}`
}

/**
 * Tells whether to show the warning. Dismissing it («Va bene») hides it until a chat
 * not seen yet starts expiring.
 *
 * @param lista The expiring chats.
 * @param visti Marks from `segnoScadenza` already dismissed.
 */
export function daAvvisare(lista: InScadenza[], visti: string[]): boolean {
  return lista.some(({ chat }) => !visti.includes(segnoScadenza(chat)))
}

/**
 * When a chat will be deleted, in Italian words.
 *
 * @example quandoScade(1) // 'da domani'
 */
export function quandoScade(giorni: number): string {
  return giorni <= 0 ? 'da oggi' : giorni === 1 ? 'da domani' : `tra ${giorni} giorni`
}

/**
 * The sentence of the warning.
 *
 * @param lista The expiring chats.
 * @example fraseScadenza(lista) // '2 chat si cancellano entro 3 giorni.'
 */
export function fraseScadenza(lista: InScadenza[]): string {
  const ultima = Math.max(0, ...lista.map((voce) => voce.giorni))
  // With different days «tra 3 giorni» would be false for those that go earlier.
  const insieme = lista.every((voce) => voce.giorni === ultima)
  const quando = insieme || !ultima ? quandoScade(ultima) : ultima === 1 ? 'entro domani' : `entro ${ultima} giorni`
  return `${lista.length} chat ${lista.length === 1 ? 'si cancella' : 'si cancellano'} ${quando}.`
}

/**
 * What to do to keep the expiring chats. Only two fit at the top: beyond that,
 * keeping chats forever is the only way left.
 *
 * @param quante How many chats are expiring.
 * @param fissate How many are already pinned.
 * @returns The advice, in Italian.
 */
export function comeTenerle(quante: number, fissate: number): string {
  const perSempre = 'nelle Impostazioni del computer metti 0 giorni (per sempre).'
  const liberi = IN_CIMA - fissate
  if (liberi <= 0) return `Hai già due chat in cima: per non perderne altre, ${perSempre}`
  const fissa = 'Per tenerne una, fissala in cima.'
  return quante > liberi ? `${fissa} Se ne fissano al massimo due: per tenerle tutte, ${perSempre}` : fissa
}

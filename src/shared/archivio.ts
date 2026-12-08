import type { Conversation, OllamaMessage } from './types'

const TESTO_PAGINA = 280
const GIORNO = 86_400_000
/** Quanti giorni prima si avvisa che una chat sta per essere cancellata. */
const PREAVVISO = 3
/** Le chat che si possono fissare in cima. */
const IN_CIMA = 2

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
  chat: Conversation
  /** Giorni di calendario che mancano. 0: da oggi, alla prima apertura di Fioca. */
  giorni: number
}

/**
 * Le chat con dei messaggi che `conservaChat` toglierà entro pochi giorni, dalla più vicina.
 * Comprende quelle già oltre: spariscono solo quando Fioca si riapre.
 */
export function inScadenza(conversations: Conversation[], retentionDays: number, now = Date.now()): InScadenza[] {
  if (retentionDays <= 0) return []
  // Con pochissimi giorni l'avviso non deve ricomparire appena si finisce di scrivere.
  const preavviso = Math.min(PREAVVISO, retentionDays - 1)
  const mezzanotte = (quando: number) => new Date(quando).setHours(0, 0, 0, 0)
  return conversations
    .filter((chat) => !chat.fissata && chat.messages.length > 0)
    .sort((a, b) => a.updatedAt - b.updatedAt)
    .map((chat) => {
      const scade = mezzanotte(chat.updatedAt + retentionDays * GIORNO)
      // Arrotondato: con il cambio dell'ora un giorno non dura 24 ore.
      return { chat, giorni: Math.max(0, Math.round((scade - mezzanotte(now)) / GIORNO)) }
    })
    .filter((voce) => voce.giorni <= preavviso)
}

/** Cambia se nella chat succede qualcosa: quando tornerà in scadenza, si avvisa di nuovo. */
export function segnoScadenza(chat: Conversation): string {
  return `${chat.id}:${chat.updatedAt}`
}

/** «Va bene» toglie l'avviso finché non entra in scadenza una chat non ancora vista. */
export function daAvvisare(lista: InScadenza[], visti: string[]): boolean {
  return lista.some(({ chat }) => !visti.includes(segnoScadenza(chat)))
}

export function quandoScade(giorni: number): string {
  return giorni <= 0 ? 'da oggi' : giorni === 1 ? 'da domani' : `tra ${giorni} giorni`
}

export function fraseScadenza(lista: InScadenza[]): string {
  const ultima = Math.max(0, ...lista.map((voce) => voce.giorni))
  // Con giorni diversi «tra 3 giorni» sarebbe falso per quelle che spariscono prima.
  const insieme = lista.every((voce) => voce.giorni === ultima)
  const quando = insieme || !ultima ? quandoScade(ultima) : ultima === 1 ? 'entro domani' : `entro ${ultima} giorni`
  return `${lista.length} chat ${lista.length === 1 ? 'si cancella' : 'si cancellano'} ${quando}.`
}

/** Cosa fare per tenerle. In cima ce ne stanno due: oltre, resta solo il «per sempre». */
export function comeTenerle(quante: number, fissate: number): string {
  const perSempre = 'nelle Impostazioni del computer metti 0 giorni (per sempre).'
  const liberi = IN_CIMA - fissate
  if (liberi <= 0) return `Hai già due chat in cima: per non perderne altre, ${perSempre}`
  const fissa = 'Per tenerne una, fissala in cima.'
  return quante > liberi ? `${fissa} Se ne fissano al massimo due: per tenerle tutte, ${perSempre}` : fissa
}

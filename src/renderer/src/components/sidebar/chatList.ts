import type { Testi } from '../../../../shared/lingue/index'
import type { Conversation } from '../../../../shared/types'

/**
 * The piece of a chat around the searched words, from any version of its messages.
 *
 * @param conversation chat to look into
 * @param filtro searched text, already lowercase
 * @returns a one-line excerpt, with a leading … if cut; empty if not found
 * @example estratto(chat, 'idraulico') // '…domani chiamo l’idraulico per il bagno'
 */
export function estratto(conversation: Conversation, filtro: string): string {
  for (const message of conversation.messages) {
    const pezzi = [message.content, ...(message.versioni || []).map((versione) => versione.content)]
    for (const pezzo of pezzi) {
      const basso = pezzo.toLocaleLowerCase('it')
      const at = basso.indexOf(filtro)
      if (at < 0) continue
      const da = Math.max(0, at - 28)
      const testo = pezzo.slice(da, at + filtro.length + 42).replace(/\s+/g, ' ').trim()
      return da > 0 ? `…${testo}` : testo
    }
  }
  return ''
}

/** Key of a heading in the chat list, which is also the key of its translated name. */
export type Gruppo = keyof Testi['barra']['gruppi']

/**
 * Which date heading a chat goes under, counting calendar days and not hours.
 *
 * @param timestamp last change, in milliseconds
 * @returns 'oggi', 'ieri', 'settimana' (less than 7 days) or 'prima'
 */
export function gruppoDi(timestamp: number): Gruppo {
  const date = new Date(timestamp)
  const now = new Date()
  /** Midnight of that day, to compare dates without the time. @param value any moment of the day */
  const start = (value: Date) => new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime()
  const day = start(now)
  const then = start(date)
  const diff = Math.round((day - then) / 86400000)
  if (diff <= 0) return 'oggi'
  if (diff === 1) return 'ieri'
  if (diff < 7) return 'settimana'
  return 'prima'
}

/** localStorage key of the open folders. */
export const CARTELLE = 'lume-cartelle'

/**
 * Which folders are open, as remembered on this device.
 *
 * @returns project id to open flag; empty if nothing readable was saved
 */
export function cartelleRicordate(): Record<string, boolean> {
  try {
    const lette = JSON.parse(localStorage.getItem(CARTELLE) || '{}') as unknown
    return lette && typeof lette === 'object' ? (lette as Record<string, boolean>) : {}
  } catch {
    return {}
  }
}

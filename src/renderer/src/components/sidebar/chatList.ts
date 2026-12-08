import type { Testi } from '../../../../shared/lingue/index'
import type { Conversation } from '../../../../shared/types'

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

export type Gruppo = keyof Testi['barra']['gruppi']

export function gruppoDi(timestamp: number): Gruppo {
  const date = new Date(timestamp)
  const now = new Date()
  const start = (value: Date) => new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime()
  const day = start(now)
  const then = start(date)
  const diff = Math.round((day - then) / 86400000)
  if (diff <= 0) return 'oggi'
  if (diff === 1) return 'ieri'
  if (diff < 7) return 'settimana'
  return 'prima'
}

export const CARTELLE = 'lume-cartelle'

/** Quali cartelle sono aperte, ricordate su questo dispositivo. */
export function cartelleRicordate(): Record<string, boolean> {
  try {
    const lette = JSON.parse(localStorage.getItem(CARTELLE) || '{}') as unknown
    return lette && typeof lette === 'object' ? (lette as Record<string, boolean>) : {}
  } catch {
    return {}
  }
}

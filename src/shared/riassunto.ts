import type { OllamaMessage } from './types'

const INIZIO = 'Riassunto della chat fin qui.'
const RIPRESA = 'Continuo da questo riassunto.'

/** I due turni che prendono il posto della chat dopo Compatta. */
export function turniDalRiassunto(riassunto: string): OllamaMessage[] {
  return [
    { role: 'user', content: `${INIZIO} Usalo come contesto, senza ripeterlo se non serve:\n\n${riassunto}` },
    { role: 'assistant', content: RIPRESA }
  ]
}

/** Il turno lasciato da Compatta: non è un messaggio di chi scrive, quindi Rifai e Modifica non lo tolgono. */
export function eRiassunto(message: OllamaMessage, indice: number): boolean {
  return indice === 0 && message.role === 'user' && message.content.startsWith(INIZIO)
}

/**
 * Quello che il modello ha in testa, scritto per chi deve riassumerlo. Si parte
 * da qui e non dai messaggi a schermo: ci sono anche gli appunti dei documenti
 * letti a parti e il riassunto di prima.
 */
export function testoPerRiassunto(transcript: OllamaMessage[]): string {
  const blocchi: string[] = []
  for (const [indice, message] of transcript.entries()) {
    if (message.hidden || message.role === 'tool') continue
    const testo = (message.content || '').trim()
    if (!testo || testo === RIPRESA) continue
    if (eRiassunto(message, indice)) blocchi.push(testo)
    else blocchi.push(`${message.role === 'user' ? 'Utente' : 'Assistente'}:\n${testo}`)
  }
  return blocchi.join('\n\n')
}

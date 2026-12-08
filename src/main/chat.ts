// The public door of a reply: the rest of the app and the tests import from here.

import { powerSaveBlocker } from 'electron'
import type { ChatStart } from '../shared/types'
import { getConversation, setActive } from './store'
import { type Emit, finita } from './reply/running'
import { scrivi } from './reply/write'
import { riassumendo } from './reply/summary'

export { rispostaInCorso, staScrivendo } from './reply/running'
export { compattaConversazione } from './reply/summary'

let current: AbortController | null = null

export const OCCUPATO = 'Il computer sta già rispondendo. Aspetta che finisca, oppure premi Stop.'

export function stopChat(): void {
  current?.abort()
  riassumendo?.abort()
}

/** `automatico`: la chat non l'ha scritta nessuno, quindi non diventa quella aperta. */
export async function startChat(emit: Emit, request: ChatStart, { automatico = false } = {}): Promise<void> {
  current?.abort()
  const controller = new AbortController()
  current = controller
  // Una domanda dal telefono non deve restare a metà perché il computer si addormenta.
  const sveglio = powerSaveBlocker?.start('prevent-app-suspension')
  try {
    if (!automatico && getConversation(request.conversationId)) setActive(request.conversationId)
    await scrivi(emit, request, controller)
  } catch (error) {
    emit({
      type: 'error',
      conversationId: request.conversationId,
      messageId: request.assistantId,
      message: error instanceof Error ? error.message : String(error)
    })
  } finally {
    // Qualunque cosa succeda, il Mac non resta segnato come occupato.
    finita(controller)
    if (current === controller) current = null
    if (sveglio !== undefined) powerSaveBlocker.stop(sveglio)
  }
}

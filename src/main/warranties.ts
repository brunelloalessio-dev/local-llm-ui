// The click on the card of a warranty: the receipt becomes a document of the project, from the window or the phone.
// ! Like a sheet photographed from the phone it only adds: it cannot replace or remove a document, and the words of the
// ! receipt come from the message, never from the page.
import { randomUUID } from 'crypto'
import { PROJECT_DOCUMENTS_MAX } from '../shared/limits'
import { newDocumentName } from '../shared/projectDocuments'
import { receivedWarranty, warrantyText } from '../shared/warranty'
import { computerTexts } from './language'
import { projectDocuments, saveProjectDocuments } from './projectDocuments'
import { knownProject } from './projectPhotos'
import { isLocked } from './storage/dataKey'
import { getConversation, saveConversation } from './store'

/**
 * Answers the card of a warranty.
 *
 * @param conversationId - the chat
 * @param messageId - the answer with the card
 * @param value - the purchase as corrected and its project, not trusted; null drops the card
 * @returns whether it was done, and why not
 */
export function decideWarranty(
  conversationId: string,
  messageId: string,
  value: unknown
): { ok: boolean; errore?: string } {
  const conversation = getConversation(conversationId)
  const message = conversation?.messages.find((item) => item.id === messageId)
  const card = message?.warranty
  if (!conversation || !message || card?.state !== 'proposed') return { ok: false }
  if (value === null) {
    message.warranty = { ...card, state: 'dropped' }
    saveConversation(conversation)
    return { ok: true }
  }
  const { warranty: words, projectDocuments: texts } = computerTexts()
  const kept = receivedWarranty(value, new Date())
  if (!kept || !knownProject(kept.projectId)) return { ok: false, errore: words.check }
  if (isLocked()) return { ok: false, errore: texts.locked }
  const documents = projectDocuments(kept.projectId)
  if (documents.length >= PROJECT_DOCUMENTS_MAX) return { ok: false, errore: texts.full(PROJECT_DOCUMENTS_MAX) }
  const name = newDocumentName(
    words.document(kept.what),
    documents.map((doc) => doc.name)
  )
  const text = warrantyText(kept, card.text)
  // For the dossier: the card says it all, and no model has to read it again.
  const sums = kept.cents ? [{ what: kept.what, cents: kept.cents, day: kept.day, page: null }] : []
  saveProjectDocuments(kept.projectId, [
    ...documents,
    { id: randomUUID(), name, text, addedAt: Date.now(), facts: { kind: 'receipt', days: [], sums, people: [] } }
  ])
  const { doubts: _settled, ...read } = card
  message.warranty = { ...read, ...kept, state: 'kept', document: name }
  saveConversation(conversation)
  return { ok: true }
}

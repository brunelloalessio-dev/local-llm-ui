import type { ProposalOnMessage } from '../shared/automationProposal'
import { computerTexts } from './language'
import { getConversation, saveAutomation, saveConversation } from './store'

/** What the user chose on the card of a proposed automation. */
export type ProposalChoice = 'crea' | 'no' | 'cambia'

/**
 * Applies the answer to the card under a message: creates the automation, drops the proposal or
 * only records that it was opened in the automations to be changed there.
 *
 * ! Creating is the only thing that changes the automations, and it happens only here, on a
 * click on the card: the model's call alone never creates one.
 *
 * @param conversationId the chat
 * @param messageId the answer carrying the proposal
 * @param choice what the user chose
 * @param locked true when this device may not change the automations (a phone without the code)
 * @param lockedMessage what to tell, if so
 * @returns whether it went well, and why not
 */
export function decideProposal(
  conversationId: string,
  messageId: string,
  choice: ProposalChoice,
  locked: boolean,
  lockedMessage: string
): { ok: boolean; errore?: string } {
  const conversation = getConversation(conversationId)
  const message = conversation?.messages.find((item) => item.id === messageId)
  const card: ProposalOnMessage | undefined = message?.automazione
  if (!conversation || !message || !card) return { ok: false, errore: computerTexts().errors.automationGone }
  // Answered already, maybe from another screen: nothing to do and nothing to create twice.
  if (card.stato !== 'proposta') return { ok: true }
  if (choice === 'crea') {
    if (locked) return { ok: false, errore: lockedMessage }
    const { proposta } = card
    const saved = saveAutomation({
      ...proposta,
      id: crypto.randomUUID(),
      quadernoId: conversation.quadernoId ?? '',
      mode: 'chat',
      attiva: true
    })
    if (!saved) return { ok: false, errore: computerTexts().errors.automationInvalid }
  }
  message.automazione = { ...card, stato: choice === 'crea' ? 'creata' : choice === 'no' ? 'scartata' : 'cambiata' }
  saveConversation(conversation)
  return { ok: true }
}

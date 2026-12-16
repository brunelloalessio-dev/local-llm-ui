import { type ChatStart } from '../../shared/types'
import { getConversation } from '../store'
import { type Emit, setWriting } from './running'
import { prepareTurn } from './prepare'
import { runModelTurn } from './modelTurn'
import { markUnfinished } from './unfinished'
import { computerTexts } from '../language'

/**
 * Writes one reply: adds the two messages, checks the server, streams the answer, runs the
 * tools the model asks for (up to `LIMITS.maxRounds` rounds) and saves the chat as it goes.
 * On Stop the abort listener closes the reply at once and this function just returns.
 * The model turn itself is `runModelTurn`.
 *
 * @param emit - sends the events to the clients
 * @param request - the message to answer
 * @param controller - aborting it stops the reply
 * @param aside - text for the model only, after the user's words
 * @param tools - external programs may be used
 */
export async function writeReply(
  emit: Emit,
  request: ChatStart,
  controller: AbortController,
  aside = '',
  tools = false
): Promise<void> {
  const conversation = getConversation(request.conversationId)
  if (!conversation) {
    emit({
      type: 'error',
      conversationId: request.conversationId,
      messageId: request.assistantId,
      message: computerTexts().errors.conversationNotFound
    })
    return
  }
  const prepared = prepareTurn(request, conversation, aside)
  if ('error' in prepared) {
    emit({
      type: 'error',
      conversationId: request.conversationId,
      messageId: request.assistantId,
      message: prepared.error
    })
    return
  }
  // Before any event of this reply: Stop and the screen both look at what is being written.
  setWriting({ conversationId: conversation.id, messageId: prepared.draft.id, controller })
  markUnfinished({ conversationId: conversation.id, messageId: prepared.draft.id, roundStart: 0, openRound: null })
  await runModelTurn(emit, request, controller, conversation, { ...prepared, tools })
}

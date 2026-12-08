import { contextOf } from '../../../../shared/context'
import { useChatChoices, useOpenChat } from './conversation'

/**
 * How full the model context is with the open chat.
 *
 * @returns `context`, null for an empty chat, and `percent`, null when it cannot be computed
 */
export function useContextUse() {
  const { conversation, status } = useOpenChat()
  const { numCtx } = useChatChoices()
  const context = conversation?.messages.length
    ? contextOf(conversation, numCtx, status?.gestisceMemoria === false)
    : null
  const percent = context?.quota == null ? null : Math.round(context.quota * 100)
  return { context, percent }
}

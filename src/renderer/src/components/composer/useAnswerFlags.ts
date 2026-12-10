import { Brain, Globe, ListChecks } from 'lucide-react'
import { useLanguage } from '../../language'
import { useChatChoices, useOpenChat } from '../chat/conversation'

/**
 * The switches on how to answer, shared by the buttons of the wide screen and the menu of the phone:
 * web search, reasoning and, in a chat, the plan first.
 *
 * @returns for each one its texts, its icon, whether it is on and how to change it; and `busy`,
 * true while the model is working and nothing can be changed
 */
export function useAnswerFlags() {
  const { casella: labels } = useLanguage().testi
  const { conversation, busy } = useOpenChat()
  const { onWebSearch, think, onThink, planFirst, onPlanFirst } = useChatChoices()
  const flags = [
    { id: 'web', texts: labels.web, Icon: Globe, on: conversation?.webSearch ?? false, set: onWebSearch },
    { id: 'think', texts: labels.ragiona, Icon: Brain, on: think, set: onThink }
  ]
  if ((conversation?.mode ?? 'chat') === 'chat') {
    flags.push({ id: 'plan', texts: labels.piano, Icon: ListChecks, on: planFirst, set: onPlanFirst })
  }
  return { flags, busy }
}

import { Brain, Globe, ListChecks } from 'lucide-react'
import { useLanguage } from '../../language'
import { useChatChoices, useOpenChat } from '../chat/conversation'
import { flagLook } from './flagLook'
import { Hint } from './Hint'

/**
 * The switches on how to answer: web search, reasoning and, in a chat, the plan first. No props.
 *
 * @returns the buttons with their tooltips
 */
export function AnswerFlags() {
  const { casella: labels } = useLanguage().testi
  const { conversation, busy } = useOpenChat()
  const { onWebSearch, think, onThink, planFirst, onPlanFirst } = useChatChoices()
  const webSearch = conversation?.webSearch ?? false
  return (
    <>
      <Hint text={labels.web.aiuto}>
        <button
          {...flagLook(webSearch)}
          aria-label={labels.web.nome}
          disabled={busy}
          onClick={() => onWebSearch(!webSearch)}
        >
          <Globe size={16} strokeWidth={1.75} />
          <span className="hidden md:inline">{labels.web.corto}</span>
        </button>
      </Hint>
      <Hint text={labels.ragiona.aiuto}>
        <button {...flagLook(think)} aria-label={labels.ragiona.nome} disabled={busy} onClick={() => onThink(!think)}>
          <Brain size={16} strokeWidth={1.75} />
          <span className="hidden md:inline">{labels.ragiona.corto}</span>
        </button>
      </Hint>
      {(conversation?.mode ?? 'chat') === 'chat' && (
        <Hint text={labels.piano.aiuto}>
          <button
            {...flagLook(planFirst)}
            aria-label={labels.piano.nome}
            disabled={busy}
            onClick={() => onPlanFirst(!planFirst)}
          >
            <ListChecks size={16} strokeWidth={1.75} />
            <span className="hidden md:inline">{labels.piano.corto}</span>
          </button>
        </Hint>
      )}
    </>
  )
}

import { useEffect } from 'react'
import { MessageCircleQuestion } from 'lucide-react'
import { chosenOption, optionForKey } from '../../../../shared/choiceQuestion'
import { useLanguage } from '../../language'
import { useAnswer } from './answerView'
import { useOpenChat } from './conversation'

/**
 * Whether a key press belongs to a field, where a number is text and not a choice.
 *
 * @param target - where the key was pressed
 * @returns true inside an input, a text area or an editable element
 */
const typing = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))

/**
 * The question the model asked with buttons, as a compact card under its answer (proposal B, 17/12/2026).
 * A tap, or a number key on the computer, sends the choice as the next message. Once the person has
 * written, the card says what was chosen, or keeps only the question when something else was written.
 *
 * @returns the card, or nothing when the answer asked nothing
 */
export function ChoiceCard() {
  const { canRetry, message, commands } = useAnswer()
  const words = useLanguage().testi.chat.choice
  const messages = useOpenChat().conversation?.messages
  const choice = message.choice
  const send = commands.onFollowUp

  useEffect(() => {
    if (!choice || !canRetry) return
    /** Picks a choice with its number, when no field has the keys. */
    const pick = (event: KeyboardEvent) => {
      // A window open over the chat has the keys: a number there is not a choice.
      if (event.metaKey || event.ctrlKey || event.altKey || typing(event.target)) return
      if (document.querySelector('[role="dialog"]')) return
      const option = optionForKey(choice, event.key)
      if (!option) return
      event.preventDefault()
      send(option)
    }
    window.addEventListener('keydown', pick)
    return () => window.removeEventListener('keydown', pick)
  }, [choice, canRetry, send])

  if (!choice) return null
  const at = messages?.findIndex((item) => item.id === message.id) ?? -1
  const chosen = canRetry ? null : chosenOption(choice, at >= 0 ? messages?.[at + 1]?.content : undefined)

  return (
    <div className="answer-card">
      <p className="card-head">
        <MessageCircleQuestion size={14} aria-hidden="true" />
        {words.title}
      </p>
      <p className="mt-3 break-words text-ui font-medium">{choice.question}</p>
      {chosen && <p className="mt-2 text-sm">{words.chosen(chosen)}</p>}
      {canRetry && (
        <>
          <div className="mt-3 flex flex-col gap-2">
            {choice.options.map((option, index) => (
              <button
                key={option}
                type="button"
                onClick={() => send(option)}
                className="flex min-h-9 items-center gap-2.5 rounded-lg border border-white/10 px-3 py-1.5 text-left text-sm text-white hover:bg-white/10"
              >
                <span className="hidden min-w-5 rounded-md border border-white/20 text-center text-micro text-white/70 md:inline-block">
                  {index + 1}
                </span>
                <span className="min-w-0 break-words">{option}</span>
              </button>
            ))}
          </div>
          <p className="mt-2 hidden text-xs text-white/70 md:block">{words.keys(choice.options.length)}</p>
        </>
      )}
    </div>
  )
}

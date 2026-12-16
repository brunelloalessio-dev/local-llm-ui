import { isHomeAddress } from '../../../../shared/modelLocation'
import { useLanguage } from '../../language'
import { useChatChoices, useOpenChat } from './conversation'

/**
 * For this chat, what stays on the computer and what leaves: model, saving, web search, Telegram,
 * Calendar. No props.
 *
 * @returns the rows of the box
 */
export function PrivacyPanel() {
  const words = useLanguage().testi.chat.privacy
  const { external, calendarOn } = useChatChoices()
  const { conversation, toTelegram } = useOpenChat()

  const online = external !== null && !isHomeAddress(external)
  const model = !external ? words.stays : online ? words.goes(external) : words.home(external)
  const rows: [string, string, boolean][] = [
    [words.model, model, online],
    [
      words.saving,
      conversation?.temporary ? words.savingTemporary : words.savingNormal,
      Boolean(conversation?.temporary)
    ],
    [words.web, conversation?.webSearch ? words.webOn : words.webOff, Boolean(conversation?.webSearch)]
  ]
  if (conversation?.telegramId) rows.push([words.telegram, words.telegramOn, true])
  else if (toTelegram) rows.push([words.telegram, words.telegramResults, true])
  // The phone never learns whether the Calendar is on: the row is shown only in the window.
  if (window.lume.kind !== 'remote')
    rows.push([words.calendar, calendarOn ? words.calendarOn : words.calendarOff, false])

  return (
    <>
      <p className="mb-2 text-ui font-medium">{words.button}</p>
      <ul className="space-y-2">
        {rows.map(([name, value, leaves]) => (
          <li key={name}>
            <span className="block text-white/70">{name}</span>
            <span className={leaves ? 'text-accent' : 'text-white/70'}>{value}</span>
          </li>
        ))}
      </ul>
    </>
  )
}

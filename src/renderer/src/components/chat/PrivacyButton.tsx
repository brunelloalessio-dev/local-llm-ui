import { useEffect, useRef, useState } from 'react'
import { Lock } from 'lucide-react'
import { isHomeAddress } from '../../../../shared/modelLocation'
import { useLanguage } from '../../language'
import { useChatChoices, useOpenChat } from './conversation'
import { Hint } from '../common/Hint'

/**
 * A lock in the bar of the chat: it opens a small box that says, for this chat, what stays on the
 * computer and what leaves (model, web search, Telegram, Calendar). No props.
 *
 * @returns the button and, while open, its box
 */
export function PrivacyButton() {
  const words = useLanguage().testi.chat.privacy
  const { external, calendarOn } = useChatChoices()
  const { conversation } = useOpenChat()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  // Closes on a click elsewhere and on Escape, like the other small menus.
  useEffect(() => {
    if (!open) return
    const away = (event: Event) => {
      if (event instanceof KeyboardEvent ? event.key === 'Escape' : !box.current?.contains(event.target as Node))
        setOpen(false)
    }
    document.addEventListener('mousedown', away)
    document.addEventListener('keydown', away)
    return () => {
      document.removeEventListener('mousedown', away)
      document.removeEventListener('keydown', away)
    }
  }, [open])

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
  // The phone never learns whether the Calendar is on: the row is shown only in the window.
  if (window.lume.kind !== 'remote')
    rows.push([words.calendar, calendarOn ? words.calendarOn : words.calendarOff, false])

  return (
    <div ref={box} className="relative">
      <Hint text={words.button}>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-label={words.button}
          aria-expanded={open}
          className="app-no-drag press grid h-11 w-11 place-items-center rounded-full text-white hover:bg-white/10 md:h-9 md:w-9"
        >
          <Lock size={18} className={online ? 'text-accent' : ''} />
        </button>
      </Hint>
      {open && (
        <div
          role="dialog"
          aria-label={words.button}
          className="absolute right-0 top-full z-30 mt-1 w-72 rounded-2xl border border-white/10 bg-surface p-3 text-xs leading-5 shadow-lg"
        >
          <p className="mb-2 text-ui font-medium">{words.button}</p>
          <ul className="space-y-2">
            {rows.map(([name, value, leaves]) => (
              <li key={name}>
                <span className="block text-white/70">{name}</span>
                <span className={leaves ? 'text-accent' : 'text-white/70'}>{value}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

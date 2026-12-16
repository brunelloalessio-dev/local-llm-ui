import { useState } from 'react'
import { CalendarDays, ChevronRight, ListTodo, Sparkle } from 'lucide-react'
import { TODAY_LINES_SHOWN } from '../../../../shared/limits'
import { useLanguage } from '../../language'
import { useChatCommands } from './conversation'
import { useToday } from './useToday'

/** The icon of each kind of line. */
const ICONS = { event: CalendarDays, reminder: ListTodo, result: Sparkle }

/**
 * «Today» under a new chat: a few lines with appointments, reminders and the automations' answers,
 * the rest behind «and N more». A tap on an answer opens its chat.
 *
 * @returns the list, or nothing when the day has nothing. No props.
 */
export function Today() {
  const words = useLanguage().testi.chat.today
  const { onOpenChat } = useChatCommands()
  const lines = useToday()
  const [all, setAll] = useState(false)
  if (!lines.length) return null
  const shown = all ? lines : lines.slice(0, TODAY_LINES_SHOWN)
  return (
    <section aria-label={words.title} className="sorge mt-8 w-full max-w-md text-left [--n:4]">
      <h2 className="px-2 text-micro uppercase tracking-wide text-white/70">{words.title}</h2>
      <ul className="mt-1">
        {shown.map((line, index) => {
          const Icon = ICONS[line.kind]
          const text = (
            <>
              <Icon size={14} className="shrink-0 text-white/70" aria-hidden="true" />
              {line.kind !== 'result' && line.time && <span className="shrink-0 text-white/70">{line.time}</span>}
              <span className="min-w-0 truncate">{line.title}</span>
              {line.kind === 'result' && <ChevronRight size={14} className="ml-auto shrink-0" aria-hidden="true" />}
            </>
          )
          return (
            <li key={index}>
              {line.kind === 'result' ? (
                <button
                  type="button"
                  onClick={() => onOpenChat(line.id)}
                  className="flex min-h-9 w-full items-center gap-2 rounded-lg px-2 text-left text-sm hover:bg-white/10"
                >
                  {text}
                </button>
              ) : (
                <p className="flex min-h-9 items-center gap-2 px-2 text-sm">{text}</p>
              )}
            </li>
          )
        })}
      </ul>
      {lines.length > shown.length && (
        <button type="button" onClick={() => setAll(true)} className="btn btn-ghost">
          {words.more(lines.length - shown.length)}
        </button>
      )}
    </section>
  )
}

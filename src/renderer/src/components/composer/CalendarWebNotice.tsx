import { useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import { mentionsCalendar } from '../../../../shared/calendar'
import { mentionsReminders } from '../../../../shared/reminders'
import { useLanguage } from '../../language'
import { useChatChoices, useMessageBox, useOpenChat } from '../chat/conversation'

/**
 * A warning above the message box, only where the card that asks before reading does not appear: other
 * devices, report and digest, chats written by an automation. Shown while Web is on, the Calendar or the reminders could be read
 * (switch on, model that stays on this computer) and the message being written is about them. They
 * are never read together with web search, so it offers to turn Web off, or to go on.
 * No props: it reads the open chat, the draft and the chat choices.
 *
 * @returns the warning, or nothing
 */
export function CalendarWebNotice() {
  const labels = useLanguage().testi.casella
  const { conversation } = useOpenChat()
  const { draft } = useMessageBox()
  const { calendarOn, remindersOn, external, onWebSearch } = useChatChoices()
  // Chats where the person chose to go on with Web: asked again only after a restart.
  const [skipped, setSkipped] = useState<string[]>([])
  const key = conversation?.id ?? ''
  const noText = !draft.trim()
  // A chat not saved yet has no id: its answer lasts only while the draft does, so the next new chat is asked again.
  if (noText && skipped.includes('')) setSkipped(skipped.filter((id) => id !== ''))
  // In a chat written in the computer's window the answer stops and asks instead.
  const asks = Boolean(window.lume.mcp) && conversation?.mode === 'chat' && !conversation.automatic
  if (asks || !conversation?.webSearch || external !== null || skipped.includes(key)) return null
  // The Calendar wins when a message names both: one warning, one question.
  const about =
    calendarOn && mentionsCalendar(draft)
      ? labels.calendarioConWeb
      : remindersOn && mentionsReminders(draft)
        ? labels.promemoriaConWeb
        : null
  if (!about) return null

  return (
    <div
      role="status"
      className="mx-1 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-amber-400/10 px-3 py-2 text-xs text-amber-200"
    >
      <AlertTriangle size={14} className="shrink-0" aria-hidden="true" />
      <span className="min-w-0 flex-1">{about}</span>
      <button
        type="button"
        className="min-h-9 py-1 text-sm rounded-full bg-white/10 px-2.5 text-white"
        onClick={() => onWebSearch(false)}
      >
        {labels.spegniWeb}
      </button>
      <button
        type="button"
        className="min-h-9 py-1 text-sm rounded-full px-2.5 text-amber-100/80"
        onClick={() => setSkipped([...skipped, key])}
      >
        {labels.vaBene}
      </button>
    </div>
  )
}

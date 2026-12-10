import { useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import { mentionsCalendar } from '../../../../shared/calendar'
import { mentionsReminders } from '../../../../shared/reminders'
import { useLanguage } from '../../language'
import { useChatChoices, useMessageBox, useOpenChat } from '../chat/conversation'
import { useExternalToolsOn } from './useExternalToolsOn'

/**
 * A warning above the message box, shown while Web is on and the model stays on this computer, for
 * what is never used together with web search. The Calendar or the reminders (switch on) when the
 * message being written is about them; otherwise the external tools, when one is switched on. It
 * offers to turn Web off, or to go on.
 * No props: it reads the open chat, the draft and the chat choices.
 *
 * @returns the warning, or nothing
 */
export function WebNotice() {
  const labels = useLanguage().testi.casella
  const { conversation } = useOpenChat()
  const { draft } = useMessageBox()
  const { calendarOn, remindersOn, external, onWebSearch } = useChatChoices()
  // Chats where the person chose to go on with Web: asked again only after a restart.
  const [skipped, setSkipped] = useState<{ chat: string; tools: boolean }[]>([])
  const key = conversation?.id ?? ''
  const writing = Boolean(draft.trim())
  // A chat not saved yet has no id: its answer lasts only while the draft does, so the next new chat is asked again.
  if (!writing && skipped.some((item) => item.chat === '')) setSkipped(skipped.filter((item) => item.chat !== ''))
  const web = Boolean(conversation?.webSearch) && external === null
  const plain = conversation?.mode === 'chat' && !conversation.automatic
  const toolsOn = useExternalToolsOn(web && plain && writing)
  if (!web) return null
  // The Calendar wins when a message names both: one warning, one question.
  const personal =
    calendarOn && mentionsCalendar(draft)
      ? labels.calendarioConWeb
      : remindersOn && mentionsReminders(draft)
        ? labels.promemoriaConWeb
        : null
  const tools = !personal && toolsOn
  const about = personal ?? (tools ? labels.strumentiConWeb : null)
  // Going on from the Calendar warning also covers the tools; the other way round does not.
  if (!about || skipped.some((item) => item.chat === key && (tools || !item.tools))) return null

  return (
    <div
      role="status"
      className="mx-1 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-amber-400/10 px-3 py-2 text-xs text-amber-200"
    >
      <AlertTriangle size={14} className="shrink-0" aria-hidden="true" />
      <span className="min-w-0 flex-1">{about}</span>
      <button
        type="button"
        className="rounded-full bg-white/10 px-2.5 py-1 text-white/90"
        onClick={() => onWebSearch(false)}
      >
        {labels.spegniWeb}
      </button>
      <button
        type="button"
        className="rounded-full px-2.5 py-1 text-amber-100/80"
        onClick={() => setSkipped([...skipped, { chat: key, tools }])}
      >
        {labels.vaBene}
      </button>
    </div>
  )
}

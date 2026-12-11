import { useState } from 'react'
import { useLanguage } from '../../language'
import { useMessageBox } from '../chat/conversation'
import { AnswerFlags } from './AnswerFlags'
import { AnswerFlagsMenu } from './AnswerFlagsMenu'
import { AttachedDocuments } from './AttachedDocuments'
import { AttachedPhoto } from './AttachedPhoto'
import { AttachMenu } from './AttachMenu'
import { CalendarWebNotice } from './CalendarWebNotice'
import { DictationButton } from './DictationButton'
import { MemoryNotice } from './MemoryNotice'
import { MessageInput } from './MessageInput'
import { ProcedureChip } from './ProcedureChip'
import { ModelMenu } from './ModelMenu'
import { ModeMenu } from './ModeMenu'
import { SendButton } from './SendButton'
import { useDictation } from './useDictation'

/**
 * The box where the message is written: attachments, text, mode and model, Web, reasoning,
 * dictation and the button that sends or stops. No props: its parts read the contexts of the chat
 * (`chat/conversation.ts`). Here stays only what they share: the refused-file or microphone message,
 * and the dictation, which sending has to stop.
 *
 * @returns the composer
 */
export function Composer() {
  const { lingua: language } = useLanguage()
  const { onSend } = useMessageBox()
  const [problem, setProblem] = useState('')
  const dictation = useDictation(setProblem)

  /** Turns the microphone off and sends the draft. */
  function submit() {
    dictation.stop()
    onSend()
  }

  return (
    <div
      lang={language}
      className="relative border-t border-white/10 bg-[#101010] px-2 pb-2 pt-1 md:rounded-[28px] md:border md:bg-[#141414] md:shadow-[0_16px_60px_rgba(0,0,0,0.4)]"
    >
      <AttachedPhoto />
      <AttachedDocuments />
      <ProcedureChip />
      {problem && <p className="px-3 pt-2 text-xs text-red-300">{problem}</p>}
      <CalendarWebNotice />
      <MemoryNotice />
      <MessageInput onSubmit={submit} onProblem={setProblem} />
      <div className="flex items-center gap-0.5 md:gap-1 md:px-1">
        <AttachMenu onProblem={setProblem} />
        <div className="flex h-9 min-w-0 items-center rounded-full bg-white/[0.05]">
          <ModeMenu />
          <span className="h-4 w-px shrink-0 bg-white/10" aria-hidden="true" />
          <ModelMenu />
        </div>
        <AnswerFlags />
        <AnswerFlagsMenu />
        <DictationButton listening={dictation.listening} onToggle={dictation.toggle} />
        <div className="ml-auto">
          <SendButton onSubmit={submit} />
        </div>
      </div>
    </div>
  )
}

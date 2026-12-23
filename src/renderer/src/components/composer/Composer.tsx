import { PromptFieldsSheet } from '../prompts/PromptFieldsSheet'
import { useState } from 'react'
import { useLanguage } from '../../language'
import { useMessageBox, useOpenChat } from '../chat/conversation'
import { isReading } from './attachmentReading'
import { AnswerFlags } from './AnswerFlags'
import { AttachedDocuments } from './AttachedDocuments'
import { AttachedPhoto } from './AttachedPhoto'
import { AttachMenu } from './AttachMenu'
import { CalendarWebNotice } from './CalendarWebNotice'
import { ChoicePair } from './ChoicePair'
import { DocumentActionChip } from './DocumentActionChip'
import { LinkActionChips } from './LinkActionChips'
import { DictationButton } from './DictationButton'
import { DictationTidy } from './DictationTidy'
import { MeetingBar } from './MeetingBar'
import { MeetingButton } from './MeetingButton'
import { MeetingContext } from './meetingState'
import { MemoryNotice } from './MemoryNotice'
import { MessageInput } from './MessageInput'
import { PaperButton } from './PaperButton'
import { PhoneControls } from './PhoneControls'
import { ProcedureChip } from './ProcedureChip'
import { SendButton } from './SendButton'
import { useAttachments } from './useAttachments'
import { useDictation } from './useDictation'
import { useMeeting } from './useMeeting'
import { useQueuedSend } from './useQueuedSend'

/**
 * The box where the message is written: attachments, text, mode and model, Web, reasoning,
 * dictation and the button that sends or stops. No props: its parts read the contexts of the chat
 * (`chat/conversation.ts`). Here stays only what they share: the refused-file or microphone message,
 * and the dictation, which sending has to stop.
 *
 * @returns the composer
 */
export function Composer() {
  const { lingua: language, testi } = useLanguage()
  const { onSend } = useMessageBox()
  const [problem, setProblem] = useState('')
  const dictation = useDictation(setProblem)
  const { addDocuments } = useAttachments(setProblem)
  const meeting = useMeeting((file, savedPath) => addDocuments([file], savedPath), setProblem)

  /** Turns the microphone off and sends the draft. */
  function submit() {
    // ! A file still being read would stay behind in the box.
    if (isReading()) return
    dictation.stop()
    onSend()
  }

  const queued = useQueuedSend(submit)
  const labels = testi.casella
  const { status } = useOpenChat()

  return (
    <MeetingContext.Provider value={meeting}>
      <div
        lang={language}
        className="composer-box relative border-t border-white/10 bg-raised px-2 pb-2 pt-1 md:rounded-[28px] md:border md:bg-raised md:shadow-[0_16px_60px_rgba(0,0,0,0.4)]"
      >
        <MeetingBar />
        <AttachedPhoto />
        <AttachedDocuments />
        <DocumentActionChip />
        <LinkActionChips />
        <ProcedureChip />
        {!dictation.listening && (
          <DictationTidy key={dictation.heard} heard={dictation.heard} onDone={dictation.clearHeard} />
        )}
        {problem && <p className="px-3 pt-2 text-xs text-red-300">{problem}</p>}
        <CalendarWebNotice />
        <MemoryNotice />
        {queued.waiting && (
          <p className="flex flex-wrap items-center gap-2 px-3 pt-2 text-xs text-amber-100/80" role="status">
            {queued.behind === 'answer'
              ? labels.inCoda
              : window.lume.kind === 'remote'
                ? labels.inAttesaRemoto
                : status?.gestisceMemoria === false
                  ? labels.inAttesaServer
                  : labels.inAttesa}
            <button type="button" onClick={queued.cancel} className="btn btn-ghost">
              {labels.annullaAttesa}
            </button>
          </p>
        )}
        <MessageInput onSubmit={queued.send} onProblem={setProblem} />
        <PromptFieldsSheet />
        {/* * It wraps when a panel beside the chat leaves it narrow, instead of piling the choices up. */}
        <div className="composer-row flex flex-wrap items-center gap-1 md:px-1">
          <AttachMenu onProblem={setProblem} />
          <PaperButton onProblem={setProblem} />
          <div className="hidden min-w-0 md:block">
            <ChoicePair />
          </div>
          <div className="flex min-w-0 flex-1 md:hidden">
            <PhoneControls />
          </div>
          {/* * On a wide screen the flags and buttons move as one block, so a wrap keeps them on the right. */}
          <div className="composer-actions contents md:ml-auto md:flex md:flex-wrap md:items-center md:justify-end md:gap-1">
            <div className="hidden md:contents">
              <AnswerFlags />
            </div>
            <DictationButton listening={dictation.listening} onToggle={dictation.toggle} />
            <div className="hidden md:contents">
              <MeetingButton />
            </div>
            <div className="ml-auto md:ml-1">
              <SendButton onSubmit={queued.send} />
            </div>
          </div>
        </div>
      </div>
    </MeetingContext.Provider>
  )
}

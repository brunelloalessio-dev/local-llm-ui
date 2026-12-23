import type { UiMessage } from '../../../../shared/types'
import { AnswerToolbar } from './AnswerToolbar'
import { AnswerReminder } from './AnswerReminder'
import { AnswerVersions } from './AnswerVersions'
import { AnswerViewContext } from './answerView'
import { AutomationCard } from './AutomationCard'
import { EventListCard } from './EventListCard'
import { EventCard } from './EventCard'
import { TimerCard } from './TimerCard'
import { CodeRunCard } from './CodeRunCard'
import { PatchCard } from './PatchCard'
import { GuideCard } from './GuideCard'
import { PdfCard } from './PdfCard'
import { BundleCard } from './BundleCard'
import { RevisionCard } from './RevisionCard'
import { WritingCard } from '../writing/WritingCard'
import { StudyCardsCard } from './StudyCardsCard'
import { BillsCard } from './BillsCard'
import { BranchNote } from './BranchNote'
import { CodingGo } from '../coding/CodingGo'
import { ContractCard } from './ContractCard'
import { ContinueReply } from './ContinueReply'
import { ExerciseCard } from './ExerciseCard'
import { ErrorCard } from './ErrorCard'
import { FeedbackReasons } from './FeedbackReasons'
import { FollowUps } from './FollowUps'
import { ChoiceCard } from './ChoiceCard'
import { ListProposalCard } from './ListProposalCard'
import { AnswerText } from './AnswerText'
import { PhotoTableCard } from './PhotoTableCard'
import { PaperBlock } from './PaperBlock'
import { MinutesCard } from './MinutesCard'
import { MemoryProposal } from './MemoryProposal'
import { PlanChoice } from './PlanChoice'
import { PlanList } from './PlanList'
import { RecurringCard } from './RecurringCard'
import { SheetChartCard } from './SheetChartCard'
import { RetryEmpty } from './RetryEmpty'
import { Sources } from './Sources'
import { ToolAskCard } from './ToolAskCard'
import { CodingAskCard } from '../coding/CodingAskCard'
import { useAnswerKeys } from './useAnswerKeys'
import { useAnswerView } from './useAnswerView'
import { UncheckedNote } from './UncheckedNote'
import { UnwrittenNote } from './UnwrittenNote'
import { VoiceReplyBar } from './VoiceReplyBar'
import { WarrantyCard } from './WarrantyCard'
import { WorkLog } from './WorkLog'

/**
 * One answer: its work, the text, the sources, the versions and the buttons.
 *
 * @param props.message the answer
 * @param props.canRetry whether it can be redone
 * @returns the answer
 */
export function Answer({ message, canRetry }: { message: UiMessage; canRetry: boolean }) {
  const view = useAnswerView(message, canRetry)
  const { shown, streaming, latest } = view
  useAnswerKeys(view)
  return (
    <AnswerViewContext.Provider value={view}>
      {/* The id tells «Rifai» on a selected passage which answer it is in; only when the latest version is on screen. */}
      <article data-risposta={latest ? message.id : ''} className="group/answer msg-in text-base leading-8 md:text-ui">
        {shown.plan && <PlanList plan={shown.plan} running={streaming && latest} />}
        <WorkLog shown={shown} running={streaming && latest} />
        {shown.content && <AnswerText messageId={message.id} text={shown.content} streaming={streaming && latest} />}
        <VoiceReplyBar />
        <UnwrittenNote />
        <UncheckedNote />
        {/* Sources show once the answer is over: before that they would move at every line. */}
        {!(streaming && latest) && <Sources message={shown} />}
        <ErrorCard />
        {!streaming && canRetry && latest && message.plan?.state === 'proposed' && (
          <PlanChoice messageId={message.id} />
        )}
        <AnswerVersions />
        <FollowUps />
        {!streaming && <ChoiceCard />}
        {!streaming && <ListProposalCard />}
        <MemoryProposal />
        {streaming && latest && <ToolAskCard message={message} />}
        {streaming && latest && <CodingAskCard message={message} />}
        {!streaming && message.automazione && <AutomationCard message={message} />}
        {!streaming &&
          message.calendarEvent &&
          (message.moreEvents?.length || message.calendarEvent.other ? (
            <EventListCard message={message} />
          ) : (
            <EventCard message={message} />
          ))}
        {message.timer && <TimerCard message={message} />}
        {!streaming && message.codeRun && <CodeRunCard message={message} />}
        {!streaming && message.patch && <PatchCard message={message} />}
        {!streaming && message.pdf && <PdfCard message={message} />}
        {!streaming && message.revision && <RevisionCard message={message} />}
        {!streaming && message.writing && <WritingCard writing={message.writing} />}
        {!streaming && message.bills && <BillsCard found={message.bills} />}
        {!streaming && <WarrantyCard />}
        {!streaming && message.paper && <PaperBlock card={message.paper} />}
        {!streaming && message.photoTable && <PhotoTableCard table={message.photoTable} />}
        {!streaming && message.exercise && <ExerciseCard exercise={message.exercise} />}
        {!streaming && message.bundle && <BundleCard bundle={message.bundle} />}
        {!streaming && message.minutes && <MinutesCard card={message.minutes} />}
        {!streaming && message.contract && <ContractCard check={message.contract} />}
        {!streaming && message.recurring && <RecurringCard found={message.recurring} />}
        {!streaming && message.sheetCharts?.map((chart, index) => <SheetChartCard key={index} chart={chart} />)}
        {!streaming && message.studyCards && <StudyCardsCard message={message} />}
        {!streaming && !message.error && <GuideCard message={message} />}
        <AnswerToolbar />
        {!streaming && view.reminding && <AnswerReminder />}
        <FeedbackReasons />
        <BranchNote />
        <RetryEmpty />
        <ContinueReply />
        <CodingGo />
      </article>
    </AnswerViewContext.Provider>
  )
}

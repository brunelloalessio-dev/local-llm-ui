import { readAloud } from '../../readAloud'
import { copyText } from './share'
import { moreItems } from './moreItems'
import { MessageTime } from './MessageTime'
import { RetryMenu } from './RetryMenu'
import { RewriteChips } from './RewriteChips'
import { TOOL, ToolbarMenu } from './ToolbarMenu'
import { useAnswer } from './answerView'
import { useLanguage } from '../../language'
import { useChatCommands } from './conversation'
import { rewriteItems } from './rewriteItems'

/**
 * On a computer the buttons of an old answer show when the pointer is over it or the focus is
 * inside; the last answer of the chat keeps them, and a phone always shows them (it has no pointer to hover).
 */
const HIDDEN_UNTIL_HOVER =
  '[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/answer:opacity-100 focus-within:opacity-100 has-[[aria-expanded=true]]:opacity-100'

/**
 * Under a finished answer: Copy, Read aloud on the last one, «Remind me», then the three ways to redo the last one
 * (shorter, simpler, translated) and a menu with what is used less, grouped (share and export, vote, this chat).
 *
 * @returns the chips, or nothing while the answer is being written or it is empty
 */
export function AnswerToolbar() {
  const view = useAnswer()
  const { testi } = useLanguage()
  const { onRewriteLast } = useChatCommands()
  const { streaming, shown, labels, copied, setCopied, setShared, shared, canRetry, latest } = view
  if (streaming || !shown.content) return null
  /** Starts or stops reading the answer aloud. */
  const read = () => readAloud(view.message.id, shown.content, view.language)
  const canRead = canRetry && latest && 'speechSynthesis' in window
  const readLabel = view.reading ? labels.stop : labels.read
  // * On the phone the row must stay on one line: reading, reminding and rewriting go into «More».
  const phone = window.matchMedia('(max-width: 767px)').matches
  const others = moreItems(view, setShared)
  if (phone && canRetry && latest) others.unshift({ label: labels.rewrite, items: rewriteItems(labels, onRewriteLast) })
  const remind = {
    label: testi.reminders.answer.button,
    onPick: () => view.setReminding(!view.reminding)
  }
  if (phone) others.unshift(remind)
  if (phone && canRead) others.unshift({ label: readLabel, onPick: read })
  return (
    <div
      className={`mt-2 flex flex-wrap items-center gap-1.5 transition-opacity ${canRetry ? '' : HIDDEN_UNTIL_HOVER}`}
    >
      <button
        type="button"
        className={TOOL}
        onClick={() => {
          if (!copyText(shown.content)) return
          setCopied(true)
        }}
      >
        {copied ? labels.copied : labels.copy}
      </button>
      {!phone && canRead && (
        <button type="button" className={TOOL} onClick={read}>
          {readLabel}
        </button>
      )}
      {!phone && (
        <button type="button" className={TOOL} aria-expanded={view.reminding} onClick={remind.onPick}>
          {remind.label}
        </button>
      )}
      {canRetry && <RetryMenu />}
      {!phone && canRetry && latest && <RewriteChips />}
      <ToolbarMenu label={shared || labels.more} items={others} />
      <MessageTime at={view.message.at} className="ml-auto px-2" />
    </div>
  )
}

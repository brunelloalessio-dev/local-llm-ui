import { readAloud } from '../../readAloud'
import { copyText } from './share'
import { moreItems } from './moreItems'
import { RetryMenu } from './RetryMenu'
import { RewriteChips } from './RewriteChips'
import { CHIP, ToolbarMenu } from './ToolbarMenu'
import { useAnswer } from './answerView'

/** The most used chips stand out from the others. */
const STRONG = 'bg-white/10 text-white'

/**
 * Under a finished answer: Copy and Retry stand out, Read aloud on the last one, then the three ways to redo the last one
 * (shorter, simpler, translated) and a menu with what is used less, grouped (share and export, vote, this chat).
 *
 * @returns the chips, or nothing while the answer is being written or it is empty
 */
export function AnswerToolbar() {
  const view = useAnswer()
  const { streaming, shown, labels, copied, setCopied, setShared, shared, canRetry, latest } = view
  if (streaming || !shown.content) return null
  const others = moreItems(view, setShared)
  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        className={`${CHIP} ${STRONG}`}
        onClick={() => {
          if (!copyText(shown.content)) return
          setCopied(true)
        }}
      >
        {copied ? labels.copied : labels.copy}
      </button>
      {canRetry && latest && 'speechSynthesis' in window && (
        <button type="button" className={CHIP} onClick={() => readAloud(view.message.id, shown.content, view.language)}>
          {view.reading ? labels.stop : labels.read}
        </button>
      )}
      {canRetry && <RetryMenu />}
      {canRetry && latest && <RewriteChips />}
      <ToolbarMenu label={shared ? labels.copied : labels.more} items={others} />
    </div>
  )
}

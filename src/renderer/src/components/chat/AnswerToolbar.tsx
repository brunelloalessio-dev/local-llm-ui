import { branchBlocked } from '../../../../shared/summary'
import { copyText, shareText } from './share'
import { readAloud } from '../../readAloud'
import { RetryMenu } from './RetryMenu'
import { useAnswer } from './answerView'

/**
 * Copy, share, read aloud, export and branch, under a finished answer.
 *
 * @returns the buttons, or nothing while the answer is being written or it is empty
 */
export function AnswerToolbar() {
  const view = useAnswer()
  const {
    streaming,
    shown,
    labels,
    copied,
    setCopied,
    setShared,
    shared,
    canRetry,
    latest,
    reading,
    message,
    language
  } = view
  if (streaming || !shown.content) return null
  return (
    <div className="mt-2 flex flex-wrap gap-1">
      <button
        type="button"
        className="rounded-lg px-2 py-1 text-xs text-white/55 hover:bg-white/10 hover:text-white"
        onClick={() => {
          if (!copyText(shown.content)) return
          setCopied(true)
        }}
      >
        {copied ? labels.copied : labels.copy}
      </button>
      <button
        type="button"
        className="rounded-lg px-2 py-1 text-xs text-white/55 hover:bg-white/10 hover:text-white"
        onClick={() => {
          void shareText(shown.content).then((result) => {
            if (result === 'copiato') setShared('Copiato')
          })
        }}
      >
        {shared ? labels.copied : labels.shareAnswer}
      </button>
      {canRetry && latest && (
        <button
          type="button"
          aria-pressed={reading}
          className="rounded-lg px-2 py-1 text-xs text-white/55 hover:bg-white/10 hover:text-white"
          onClick={() => readAloud(message.id, shown.content, language)}
        >
          {reading ? labels.stop : labels.read}
        </button>
      )}
      <button
        type="button"
        className="rounded-lg px-2 py-1 text-xs text-white/55 hover:bg-white/10 hover:text-white"
        onClick={() => {
          const name = shown.content.split('\n').find((line) => line.trim()) || labels.answerName
          void window.lume.exportMarkdown(name.replace(/^#+\s*/, ''), shown.content)
        }}
      >
        {labels.exportMarkdown}
      </button>
      <button
        type="button"
        title={labels.branch}
        onClick={() => {
          // Said on screen, not silently refused by the computer.
          const conversation = view.conversation
          if (conversation && branchBlocked(conversation.transcript, conversation.messages, message.id))
            return view.setBranchNote(true)
          view.commands.onBranch(message.id)
        }}
        className="rounded-lg px-2 py-1 text-xs text-white/55 hover:bg-white/10 hover:text-white"
      >
        {labels.branchShort}
      </button>
      {canRetry && <RetryMenu />}
    </div>
  )
}

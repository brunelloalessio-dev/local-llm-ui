import { branchBlocked } from '../../../../shared/summary'
import { TRANSLATE_TARGETS } from '../../../../shared/rewrite'
import { chatText } from './messages'
import { copyText, shareText } from './share'
import { readAloud } from '../../readAloud'
import { RetryMenu } from './RetryMenu'
import { CHIP, ToolbarMenu, type ToolbarItem } from './ToolbarMenu'
import { useChatCommands } from './conversation'
import { useAnswer } from './answerView'

/** The most used chips stand out from the others. */
const STRONG = 'bg-white/10 text-white/90'

/**
 * Under a finished answer: Copy and Retry stand out, then the three ways to redo the last one
 * (shorter, simpler, translated) and a menu with what is used less (share, read, export, branch).
 *
 * @returns the chips, or nothing while the answer is being written or it is empty
 */
export function AnswerToolbar() {
  const view = useAnswer()
  const { onRewriteLast } = useChatCommands()
  const { streaming, shown, labels, copied, setCopied, setShared, shared, canRetry, latest, reading, message } = view
  if (streaming || !shown.content) return null
  const others: ToolbarItem[] = [
    {
      label: labels.shareAnswer,
      onPick: () => {
        void shareText(shown.content).then((result) => {
          if (result === 'copiato') setShared('Copiato')
        })
      }
    },
    ...(canRetry && latest
      ? [
          {
            label: reading ? labels.stop : labels.read,
            onPick: () => readAloud(message.id, shown.content, view.language)
          }
        ]
      : []),
    {
      label: labels.exportMarkdown,
      onPick: () => {
        const name = shown.content.split('\n').find((line) => line.trim()) || labels.answerName
        void window.lume.exportMarkdown(name.replace(/^#+\s*/, ''), shown.content)
      }
    },
    {
      label: labels.exportChat,
      onPick: () => {
        const conversation = view.conversation
        if (!conversation || conversation.messages.length === 0) return
        void window.lume.exportMarkdown(conversation.title || labels.chatName, chatText(conversation, labels))
      }
    },
    {
      label: labels.branchShort,
      onPick: () => {
        // Said on screen, not silently refused by the computer.
        const conversation = view.conversation
        if (conversation && branchBlocked(conversation.transcript, conversation.messages, message.id))
          return view.setBranchNote(true)
        view.commands.onBranch(message.id)
      }
    }
  ]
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
      {canRetry && <RetryMenu />}
      {canRetry && latest && (
        <>
          <button type="button" className={CHIP} onClick={() => onRewriteLast('shorter')}>
            {labels.shorter}
          </button>
          <button type="button" className={CHIP} onClick={() => onRewriteLast('simpler')}>
            {labels.simpler}
          </button>
          <ToolbarMenu
            label={labels.translate}
            title={labels.translateInto}
            items={TRANSLATE_TARGETS.map((language) => ({
              label: language,
              onPick: () => onRewriteLast('translate', language)
            }))}
          />
        </>
      )}
      <ToolbarMenu label={shared ? labels.copied : labels.more} items={others} />
    </div>
  )
}

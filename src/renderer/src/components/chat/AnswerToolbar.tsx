import { branchBlocked } from '../../../../shared/summary'
import { chatText } from './messages'
import { saveHtml } from './saveHtml'
import { copyText, shareText } from './share'
import { readAloud } from '../../readAloud'
import { RetryMenu } from './RetryMenu'
import { RewriteChips } from './RewriteChips'
import { CHIP, ToolbarMenu, type ToolbarItem } from './ToolbarMenu'
import { useAnswer } from './answerView'
import { DECISIONS_PANEL } from './revisionOpen'

/** The most used chips stand out from the others. */
const STRONG = 'bg-white/10 text-white/90'

/**
 * The lines that save the whole chat. The PDF is printed by this window:
 * a phone keeps the Markdown line and has no PDF.
 *
 * @param view the answer on screen
 * @returns the menu lines
 */
function chatExportItems(view: ReturnType<typeof useAnswer>): ToolbarItem[] {
  const { labels } = view
  /**
   * Writes the chat, as Markdown, HTML, PDF or Word.
   *
   * @param as the file to write
   * @param share true to hand the PDF to the Mac share menu (AirDrop…) instead of a file
   */
  const save = (as: 'md' | 'html' | 'pdf' | 'docx', share = false) => {
    const conversation = view.conversation
    if (!conversation || conversation.messages.length === 0) return
    const name = conversation.title || labels.chatName
    const text = chatText(conversation, labels)
    if (share) void window.lume.shareChat(name, text)
    else if (as === 'html') saveHtml(name, text)
    else if (as === 'pdf') void window.lume.exportPdf(name, text)
    else if (as === 'docx') void window.lume.exportDocx(name, text)
    else void window.lume.exportMarkdown(name, text)
  }
  return [
    { label: labels.exportChat, onPick: () => save('md') },
    { label: labels.exportChatHtml, onPick: () => save('html') },
    ...(window.lume.kind === 'remote'
      ? []
      : [
          { label: labels.exportChatPdf, onPick: () => save('pdf') },
          { label: labels.exportChatDocx, onPick: () => save('docx') }
        ]),
    ...(window.lume.kind !== 'remote' && /Mac/.test(navigator.platform)
      ? [{ label: labels.shareChat, onPick: () => save('pdf', true) }]
      : [])
  ]
}

/**
 * A file name for one answer: its first line without the Markdown marks.
 *
 * @param view the answer on screen
 * @returns the name, without extension
 */
function answerName(view: ReturnType<typeof useAnswer>): string {
  const first = view.shown.content.split('\n').find((line) => line.trim()) || view.labels.answerName
  return first
    .replace(/^#+\s*/, '')
    .replace(/[*_`]/g, '')
    .slice(0, 60)
}

/**
 * The bookmark line and the two lines that mark the answer as good or to improve; a second pick takes
 * the mark away. The marks of good and to improve stay on this computer.
 *
 * @param view the answer on screen
 * @returns the menu lines
 */
function ratingItems(view: ReturnType<typeof useAnswer>): ToolbarItem[] {
  const { labels, message } = view
  /** Marks the answer, or clears the mark if it is already that one. */
  const rate = (vote: 'good' | 'bad') =>
    void window.lume.valutaRisposta(view.conversation?.id ?? '', message.id, message.feedback === vote ? 'none' : vote)
  return [
    {
      label: message.starred ? labels.unbookmark : labels.bookmark,
      onPick: () => void window.lume.segnaMessaggio(view.conversation?.id ?? '', message.id, !message.starred)
    },
    { label: `${message.feedback === 'good' ? '✓ ' : ''}${labels.rateGood}`, onPick: () => rate('good') },
    { label: `${message.feedback === 'bad' ? '✓ ' : ''}${labels.rateBad}`, onPick: () => rate('bad') }
  ]
}

/**
 * Under a finished answer: Copy and Retry stand out, then the three ways to redo the last one
 * (shorter, simpler, translated) and a menu with what is used less (share, read, export, branch).
 *
 * @returns the chips, or nothing while the answer is being written or it is empty
 */
export function AnswerToolbar() {
  const view = useAnswer()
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
    // The PDF and Word printers are in the window: the phone has only the Markdown line above.
    ...(window.lume.kind === 'remote'
      ? []
      : [
          { label: labels.exportAnswerPdf, onPick: () => void window.lume.exportPdf(answerName(view), shown.content) },
          { label: labels.exportAnswerDocx, onPick: () => void window.lume.exportDocx(answerName(view), shown.content) }
        ]),
    // * A second look by the model at its own answer: a new version, kept next to the first.
    ...(canRetry && latest
      ? [{ label: view.reliability.recheck, onPick: () => view.commands.onRewriteLast('check') }]
      : []),
    ...ratingItems(view),
    { label: view.reliability.decisions.title, onPick: () => view.openPanel(DECISIONS_PANEL) },
    ...chatExportItems(view),
    // * Needs something before it to summarise: not offered on the very first answer of a short chat.
    ...(view.conversation && view.conversation.messages.length > 2
      ? [{ label: labels.continueShort, onPick: () => view.commands.onContinue(message.id) }]
      : []),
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
      {canRetry && latest && <RewriteChips />}
      <ToolbarMenu label={shared ? labels.copied : labels.more} items={others} />
    </div>
  )
}

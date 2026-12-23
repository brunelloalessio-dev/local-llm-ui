// The lines of the «More» menu under an answer: the frequent ones in sight, the rest in three groups.
import { withoutDrawn } from '../../../../shared/drawnBlocks'
import { printPage } from '../common/printPage'
import { chatProcedure } from '../../../../shared/chatProcedure'
import { branchBlocked } from '../../../../shared/summary'
import { newId } from '../../newId'
import type { useAnswer } from './answerView'
import { chatText } from './messages'
import { DECISIONS_PANEL, READING_PREFIX } from './revisionOpen'
import { saveHtml } from './saveHtml'
import { shareText } from './share'
import type { ToolbarItem } from './ToolbarMenu'

/** Characters from which «Reading mode» is offered. */
const READING_MIN = 600

type View = ReturnType<typeof useAnswer>

/**
 * A file name for one answer: its first line without the Markdown marks.
 *
 * @param view the answer on screen
 * @returns the name, without extension
 */
function answerName(view: View): string {
  const first = view.shown.content.split('\n').find((line) => line.trim()) || view.labels.answerName
  return first
    .replace(/^#+\s*/, '')
    .replace(/[*_`]/g, '')
    .slice(0, 60)
}

/**
 * The formats of the whole chat. The PDF and Word are printed by the computer's window:
 * a phone has Markdown and HTML.
 *
 * @param view the answer on screen
 * @returns the row of the chat, and AirDrop on a Mac
 */
function chatExport(view: View): ToolbarItem[] {
  const { labels } = view
  /**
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
  const local = window.lume.kind !== 'remote'
  return [
    {
      label: labels.menuChat,
      choices: [
        { short: '.md', label: labels.exportChat, onPick: () => save('md') },
        { short: '.html', label: labels.exportChatHtml, onPick: () => save('html') },
        ...(local
          ? [
              { short: '.pdf', label: labels.exportChatPdf, onPick: () => save('pdf') },
              { short: '.docx', label: labels.exportChatDocx, onPick: () => save('docx') }
            ]
          : [])
      ]
    },
    ...(local && /Mac/.test(navigator.platform) ? [{ label: labels.shareChat, onPick: () => save('pdf', true) }] : [])
  ]
}

/**
 * «Share and export»: the answer and the whole chat.
 *
 * @param view the answer on screen
 * @param setShared says that the answer was copied
 * @returns the lines of the group
 */
function exportItems(view: View, setShared: (text: string) => void): ToolbarItem[] {
  const { labels, shown } = view
  const local = window.lume.kind !== 'remote'
  const words = withoutDrawn(shown.content)
  return [
    {
      label: labels.shareAnswer,
      onPick: () => {
        void shareText(shown.content).then((result) => {
          if (result === 'copiato') setShared(labels.copied)
        })
      }
    },
    {
      label: labels.menuAnswer,
      choices: [
        {
          short: '.md',
          label: labels.exportMarkdown,
          onPick: () => void window.lume.exportMarkdown(answerName(view), shown.content)
        },
        ...(local
          ? [
              {
                short: '.pdf',
                label: labels.exportAnswerPdf,
                onPick: () => void window.lume.exportPdf(answerName(view), shown.content)
              },
              {
                short: '.docx',
                label: labels.exportAnswerDocx,
                onPick: () => void window.lume.exportDocx(answerName(view), shown.content)
              },
              // The cards are drawn by the screen, not by the page of the picture: with nothing else there is no picture.
              ...(words.trim()
                ? [
                    {
                      short: '.png',
                      label: labels.exportAnswerImage,
                      onPick: () => void window.lume.exportImage?.(answerName(view), words)
                    }
                  ]
                : [])
            ]
          : [])
      ]
    },
    {
      label: labels.printAnswer,
      onPick: () =>
        printPage({ title: answerName(view), parts: [{ kind: 'markdown', text: withoutDrawn(shown.content) }] })
    },
    ...chatExport(view)
  ]
}

/**
 * «Vote»: good or to improve; a second pick takes the mark away. The marks stay on this computer.
 *
 * @param view the answer on screen
 * @returns the lines of the group
 */
function voteItems(view: View): ToolbarItem[] {
  const { labels, message } = view
  /** Marks the answer, or clears the mark if it is already that one. */
  const rate = (vote: 'good' | 'bad') =>
    void window.lume.valutaRisposta(view.conversation?.id ?? '', message.id, message.feedback === vote ? 'none' : vote)
  return [
    { label: `${message.feedback === 'good' ? '✓ ' : ''}${labels.rateGood}`, onPick: () => rate('good') },
    { label: `${message.feedback === 'bad' ? '✓ ' : ''}${labels.rateBad}`, onPick: () => rate('bad') }
  ]
}

/**
 * «This chat»: what was decided, continue from here, branch.
 *
 * @param view the answer on screen
 * @returns the lines of the group
 */
function chatItems(view: View, setShared: (text: string) => void): ToolbarItem[] {
  const { labels, message } = view
  /** Saves the requests of this chat as a procedure, and says so on the «More» button. */
  const saveProcedure = () => {
    const conversation = view.conversation
    const made = conversation && chatProcedure(conversation.title, conversation.messages, labels.chatName)
    if (!made) return
    void window.lume
      .salvaPrompt({ id: newId(), nome: made.nome, testo: made.testo, procedure: true })
      .then((result) => setShared(result.ok ? labels.procedureSaved : result.errore || ''))
  }
  return [
    { label: view.reliability.decisions.title, onPick: () => view.openPanel(DECISIONS_PANEL) },
    // * Needs something before it to summarise: not offered on the very first answer of a short chat.
    ...(view.conversation && view.conversation.messages.length > 2
      ? [{ label: labels.continueShort, onPick: () => view.commands.onContinue(message.id) }]
      : []),
    // * Not on a phone: procedures are made and kept on the computer's screens.
    ...(window.lume.kind !== 'remote' && view.conversation?.messages.some((item) => item.role === 'user')
      ? [{ label: labels.saveAsProcedure, onPick: saveProcedure }]
      : []),
    // * Not while the answer is still being written, and not for an empty one.
    ...(message.content.trim() ? [{ label: labels.aside, onPick: () => view.commands.onAside(message.id) }] : []),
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
}

/**
 * The whole menu.
 *
 * @param view the answer on screen
 * @param setShared says that the answer was copied
 * @returns the first level, with its groups
 */
export function moreItems(view: View, setShared: (text: string) => void): ToolbarItem[] {
  const { labels, message, canRetry, latest, shown } = view
  const again = canRetry && latest
  return [
    // * Only for an answer long enough to be worth a page of its own.
    ...(shown.content.length > READING_MIN
      ? [{ label: labels.readingMode, onPick: () => view.openPanel(READING_PREFIX + message.id) }]
      : []),
    {
      label: message.starred ? labels.unbookmark : labels.bookmark,
      onPick: () => void window.lume.segnaMessaggio(view.conversation?.id ?? '', message.id, !message.starred)
    },
    // * A second look by the model at its own answer: a new version, kept next to the first.
    ...(again ? [{ label: view.reliability.recheck, onPick: () => view.commands.onRewriteLast('check') }] : []),
    { label: labels.menuExport, items: exportItems(view, setShared) },
    { label: labels.menuVote, items: voteItems(view) },
    { label: labels.menuThisChat, items: chatItems(view, setShared) }
  ]
}

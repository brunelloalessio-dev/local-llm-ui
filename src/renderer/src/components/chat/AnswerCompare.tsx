import { createPortal } from 'react-dom'
import { alignParagraphs } from '../../../../shared/alignParagraphs'
import { Modal } from '../common/Modal'
import { MarkdownView } from './MarkdownView'
import { useAnswer } from './answerView'
import { messageView } from './messages'

/**
 * Two versions of a redone answer side by side: an earlier one and the one now in the chat.
 * «Keep this one» on the earlier column puts it in the chat; the other closes the window.
 * It draws on the body, like the palette.
 *
 * @param props.older which earlier version is on the left, as in `versioni`
 * @param props.onClose closes the window
 * @returns the window
 */
export function AnswerCompare({ older, onClose }: { older: number; onClose: () => void }) {
  const { message, conversation, labels } = useAnswer()
  const left = messageView(message, older)
  const columns = [
    { key: 'older', shown: left, keep: labels.keepVersion, pick: true },
    { key: 'current', shown: message, keep: labels.keepCurrent, pick: false }
  ]
  // Same number of paragraphs on both sides: show them row by row, so a translation sits by its original.
  const rows = alignParagraphs(left.content, message.content)
  return createPortal(
    <div className="sheet-shade fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-6">
      <Modal label={labels.compareTitle} onClose={onClose}>
        <div className="app-no-drag flex max-h-[88dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-raised shadow-2xl">
          <h2 className="border-b border-white/[0.07] px-4 py-3 text-base font-medium text-white">
            {labels.compareTitle}
          </h2>
          <div className="min-h-0 flex-1 overflow-y-auto bg-white/[0.07]">
            <div className="grid gap-px md:grid-cols-2">
              {columns.map(({ key, shown }) => (
                <p key={key} className="bg-raised px-4 pt-4 text-xs text-white/70">
                  {key === 'older' ? labels.compareEarlier : labels.compareNow}
                  {shown.modello ? ` · ${shown.modello}` : ''}
                </p>
              ))}
              {rows
                ? rows.flatMap((row, at) =>
                    row.map((text, column) => (
                      <div key={`${at}-${column}`} className="min-w-0 bg-raised px-4 py-2 text-sm">
                        <MarkdownView text={text} />
                      </div>
                    ))
                  )
                : columns.map(({ key, shown }) => (
                    <div key={key} className="min-w-0 bg-raised px-4 py-2 text-sm">
                      <MarkdownView text={shown.content} />
                    </div>
                  ))}
              {columns.map(({ key, keep, pick }) => (
                <div key={key} className="bg-raised p-4">
                  <button
                    type="button"
                    autoFocus={!pick}
                    onClick={() => {
                      if (pick && conversation) void window.lume.tieniVersione(conversation.id, message.id, older)
                      onClose()
                    }}
                    className={`btn btn-lg press ${pick ? '' : 'btn-solid'}`}
                  >
                    {keep}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Modal>
    </div>,
    document.body
  )
}

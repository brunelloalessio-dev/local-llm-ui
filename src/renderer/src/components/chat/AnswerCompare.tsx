import { useEffect } from 'react'
import { createPortal } from 'react-dom'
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
  // On the window: the shade is not an element that takes the focus.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  const columns = [
    { key: 'older', shown: left, keep: labels.keepVersion, pick: true },
    { key: 'current', shown: message, keep: labels.keepCurrent, pick: false }
  ]
  return createPortal(
    <div
      className="sheet-shade fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-6"
      onMouseDown={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={labels.compareTitle}
        className="app-no-drag flex max-h-[88dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-raised shadow-2xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <h2 className="border-b border-white/[0.07] px-4 py-3 text-base font-medium text-white">
          {labels.compareTitle}
        </h2>
        <div className="grid min-h-0 flex-1 gap-px overflow-y-auto bg-white/[0.07] md:grid-cols-2">
          {columns.map(({ key, shown, keep, pick }) => (
            <section key={key} className="flex min-w-0 flex-col gap-3 bg-raised p-4">
              <p className="text-xs text-white/50">
                {key === 'older' ? labels.compareEarlier : labels.compareNow}
                {shown.modello ? ` · ${shown.modello}` : ''}
              </p>
              <div className="min-h-0 flex-1 text-sm">
                <MarkdownView text={shown.content} />
              </div>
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
            </section>
          ))}
        </div>
      </div>
    </div>,
    document.body
  )
}

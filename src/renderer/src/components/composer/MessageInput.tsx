import { useEffect, useRef, type ClipboardEvent } from 'react'
import { useLanguage } from '../../language'
import { useMessageBox, useOpenChat } from '../chat/conversation'
import { useAttachments } from './useAttachments'
import { useCanSend } from './useCanSend'

/**
 * The text of the message. Enter sends, Shift+Enter goes to a new line, a pasted picture is attached.
 *
 * @param props.onSubmit sends the message
 * @param props.onProblem shows why a pasted picture was refused
 * @returns the textarea with its hidden label
 */
export function MessageInput({ onSubmit, onProblem }: { onSubmit: () => void; onProblem: (problem: string) => void }) {
  const { casella: labels } = useLanguage().testi
  const { draft, onDraft } = useMessageBox()
  const { status, busy } = useOpenChat()
  const { addPhoto } = useAttachments(onProblem)
  const canSend = useCanSend()
  const ref = useRef<HTMLTextAreaElement>(null)
  const disabled = status?.online === false

  /**
   * Attaches a pasted picture; pasted text is left to the textarea.
   *
   * @param event the paste event
   */
  function pasteImage(event: ClipboardEvent<HTMLTextAreaElement>) {
    const items = [...(event.clipboardData?.items || [])]
    const picture = items.find((item) => item.kind === 'file' && item.type.startsWith('image/'))?.getAsFile()
    if (!picture) return
    event.preventDefault()
    addPhoto(picture)
  }

  // The box grows with the text up to a limit; resetting first lets it shrink too.
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = '0px'
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`
  }, [draft])

  return (
    <>
      <label className="sr-only" htmlFor="messaggio">
        {labels.messaggio}
      </label>
      <textarea
        id="messaggio"
        ref={ref}
        rows={1}
        value={draft}
        disabled={disabled}
        placeholder={disabled ? labels.modelloMuto : labels.chiedi}
        onChange={(event) => onDraft(event.target.value)}
        onPaste={pasteImage}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault()
            if (busy || !canSend) return
            onSubmit()
          }
        }}
        className="max-h-44 w-full resize-none bg-transparent px-3 py-3 text-base leading-7 text-white outline-none placeholder:text-white/45 disabled:opacity-50 md:text-[15px]"
      />
    </>
  )
}

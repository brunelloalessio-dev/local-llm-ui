import { useEffect, useRef, type ClipboardEvent } from 'react'
import type { SavedPrompt } from '../../../../shared/prompts'
import { useLanguage } from '../../language'
import { useMessageBox, useOpenChat } from '../chat/conversation'
import { useAttachments } from './useAttachments'
import { SlashMenu } from './SlashMenu'
import { useCanSend } from './useCanSend'
import { useSlashMenu } from './useSlashMenu'

/**
 * The text of the message. Enter sends, Shift+Enter goes to a new line, a pasted picture is attached.
 *
 * @param props.onSubmit sends the message
 * @param props.onProblem shows why a pasted picture was refused
 * @returns the textarea with its hidden label
 */
export function MessageInput({ onSubmit, onProblem }: { onSubmit: () => void; onProblem: (problem: string) => void }) {
  const { casella: labels } = useLanguage().testi
  const { draft, onDraft, onProcedure } = useMessageBox()
  const { status, busy } = useOpenChat()
  const { addPhotos } = useAttachments(onProblem)
  const canSend = useCanSend()
  const slash = useSlashMenu(draft)
  const ref = useRef<HTMLTextAreaElement>(null)
  const disabled = status?.online === false

  /**
   * Uses a prompt from the «/» menu: its text goes in the box; a procedure is chosen and the slash is cleared.
   *
   * @param prompt the one picked
   */
  function pick(prompt: SavedPrompt) {
    if (prompt.procedure) {
      onProcedure({ id: prompt.id, nome: prompt.nome })
      onDraft('')
    } else onDraft(prompt.testo)
  }

  /**
   * Attaches a pasted picture; pasted text is left to the textarea.
   *
   * @param event the paste event
   */
  function pasteImage(event: ClipboardEvent<HTMLTextAreaElement>) {
    const items = [...(event.clipboardData?.items || [])]
    const pictures = items
      .filter((item) => item.kind === 'file' && item.type.startsWith('image/'))
      .map((item) => item.getAsFile())
      .filter((file): file is File => Boolean(file))
    if (!pictures.length) return
    event.preventDefault()
    void addPhotos(pictures)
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
      {slash.open && <SlashMenu items={slash.items} index={slash.index} onPick={pick} />}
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
          if (event.nativeEvent.isComposing) return
          // With the «/» menu open, the arrows and Enter work on it, not on the text.
          if (slash.open) {
            const { items, index } = slash
            if (event.key === 'Escape') {
              event.preventDefault()
              slash.close()
              return
            }
            if (items.length && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
              event.preventDefault()
              slash.setIndex((index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length)
              return
            }
            if (items.length && (event.key === 'Enter' || event.key === 'Tab') && !event.shiftKey) {
              event.preventDefault()
              pick(items[index])
              return
            }
          }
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

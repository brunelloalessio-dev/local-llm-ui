import { useEffect, useRef, type ClipboardEvent, type KeyboardEvent } from 'react'
import type { SavedPrompt } from '../../../../shared/prompts'
import { sentTexts, stepHistory } from '../../../../shared/sentHistory'
import { useLanguage } from '../../language'
import { useMessageBox, useOpenChat } from '../chat/conversation'
import { useAttachments } from './useAttachments'
import { SlashMenu } from './SlashMenu'
import { useCanSend } from './useCanSend'
import { useSlashMenu } from './useSlashMenu'
import { useWarmWhileTyping } from './useWarmWhileTyping'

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
  const { conversation, status, busy } = useOpenChat()
  const { addPhotos } = useAttachments(onProblem)
  const canSend = useCanSend()
  const slash = useSlashMenu(draft)
  useWarmWhileTyping()
  const ref = useRef<HTMLTextAreaElement>(null)
  // Where the arrows have taken the user among the messages sent (-1: none), and the text they put in the box.
  const walk = useRef({ position: -1, shown: '' })
  const disabled = status?.online === false
  // A recalled message that starts with «/» is not a search in the prompts.
  const menuOpen = slash.open && walk.current.position < 0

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
   * Up arrow at the start of the box brings back the messages already sent; down arrow goes forward
   * and ends on what was being written.
   *
   * @param event the key press
   * @returns true if the key was used
   */
  function walkSent(event: KeyboardEvent<HTMLTextAreaElement>): boolean {
    const up = event.key === 'ArrowUp'
    if ((!up && event.key !== 'ArrowDown') || event.shiftKey || event.altKey || event.metaKey || event.ctrlKey)
      return false
    const { selectionStart, selectionEnd, value } = event.currentTarget
    const walking = walk.current.position >= 0
    // Only when the caret has no further line to go to, so moving inside a long message still works.
    // While walking, the caret sits at the end of the recalled text: the first line is enough to go further back.
    const edge = up
      ? walking
        ? !value.slice(0, selectionStart).includes('\n')
        : selectionStart === 0 && selectionEnd === 0
      : walking && selectionStart === value.length
    if (!edge || (up && value !== '' && !walking)) return false
    const step = stepHistory(sentTexts(conversation?.messages ?? []), walk.current.position, up ? 'up' : 'down')
    if (step.position === walk.current.position) return walking
    walk.current.position = step.position
    walk.current.shown = step.text ?? ''
    onDraft(walk.current.shown)
    event.preventDefault()
    return true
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

  // The walk ends when the box holds anything but what the arrows put there (sent, dictated, a prompt, another chat).
  useEffect(() => {
    if (draft !== walk.current.shown) walk.current.position = -1
  }, [draft, conversation?.id])

  // The box grows with the text up to a limit; resetting first lets it shrink too.
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = '0px'
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`
  }, [draft])

  return (
    <>
      {menuOpen && <SlashMenu items={slash.items} index={slash.index} onPick={pick} />}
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
        onChange={(event) => {
          walk.current.position = -1
          onDraft(event.target.value)
        }}
        onPaste={pasteImage}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return
          // With the «/» menu open, the arrows and Enter work on it, not on the text.
          if (menuOpen) {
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
          if (walkSent(event)) return
          if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault()
            if (busy || !canSend) return
            onSubmit()
          }
        }}
        className="max-h-44 w-full resize-none bg-transparent px-3 py-3 text-base leading-7 text-white outline-none placeholder:text-white/50 disabled:opacity-50 md:text-ui"
      />
    </>
  )
}

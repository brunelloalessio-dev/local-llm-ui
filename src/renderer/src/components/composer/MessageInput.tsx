import { promptFields } from '../../../../shared/promptFields'
import { askFields } from '../prompts/promptFieldsStore'
import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react'
import type { SavedPrompt } from '../../../../shared/prompts'
import type { SlashItem } from '../../../../shared/slashCommands'
import { sentTexts, stepHistory } from '../../../../shared/sentHistory'
import { useLanguage } from '../../language'
import { useChatChoices, useChatCommands, useMessageBox, useOpenChat } from '../chat/conversation'
import { useAttachments } from './useAttachments'
import { ExamplesMenu } from './ExamplesMenu'
import { SlashMenu } from './SlashMenu'
import { useReadyToSend } from './useCanSend'
import { useSlashMenu } from './useSlashMenu'
import { useWarmWhileTyping } from './useWarmWhileTyping'

/**
 * The text of the message, always writable: with the server off, Enter leaves it waiting. Enter sends, Shift+Enter goes to a new line, a pasted picture is attached.
 *
 * @param props.onSubmit sends the message
 * @param props.onProblem shows why a pasted picture was refused
 * @returns the textarea with its hidden label
 */
export function MessageInput({ onSubmit, onProblem }: { onSubmit: () => void; onProblem: (problem: string) => void }) {
  const { casella: labels } = useLanguage().testi
  const { draft, onDraft, onProcedure } = useMessageBox()
  const { conversation } = useOpenChat()
  const { addPhotos } = useAttachments(onProblem)
  const choices = useChatChoices()
  const commands = useChatCommands()
  const canSend = useReadyToSend()
  const slash = useSlashMenu(draft)
  useWarmWhileTyping()
  const ref = useRef<HTMLTextAreaElement>(null)
  // Where the arrows have taken the user among the messages sent (-1: none), the text they put in the box
  // and the chat it was in.
  const [walk, setWalk] = useState({ position: -1, shown: '', chat: '' })
  // * The walk ends by itself when the box holds anything but what the arrows put there (typed, sent,
  // * dictated, a prompt) or another chat is open: nothing has to remember to stop it.
  const walking = walk.position >= 0 && draft === walk.shown && walk.chat === (conversation?.id ?? '')
  // A recalled message that starts with «/» is not a search in the prompts.
  const menuOpen = slash.open && !walking

  /**
   * Uses a prompt from the «/» menu: its text goes in the box; a procedure is chosen and the slash is cleared.
   *
   * @param prompt the one picked
   */
  function pick(prompt: SavedPrompt | SlashItem) {
    const command = 'command' in prompt ? prompt.command : undefined
    if (command) {
      // «/model» alone only completes the word, so the installed models show.
      if (command.id === 'model' && !command.model) return onDraft(`${prompt.nome} `)
      onDraft('')
      if (command.id === 'new') commands.onNew()
      else if (command.id === 'web') choices.onWebSearch(!conversation?.webSearch)
      else if (command.id === 'think') choices.onThink(!choices.think)
      else if (command.id === 'plan') choices.onPlanFirst(!choices.planFirst)
      else if (command.id === 'compact') commands.onCompact()
      else if (command.model) choices.onModel(command.model)
      return
    }
    // A saved request with blanks asks for its values first, in a small form.
    if (promptFields(prompt.testo).length) {
      onDraft('')
      return askFields(prompt)
    }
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
    // Only when the caret has no further line to go to, so moving inside a long message still works.
    // While walking, the caret sits at the end of the recalled text: the first line is enough to go further back.
    const edge = up
      ? walking
        ? !value.slice(0, selectionStart).includes('\n')
        : selectionStart === 0 && selectionEnd === 0
      : walking && selectionStart === value.length
    if (!edge || (up && value !== '' && !walking)) return false
    const from = walking ? walk.position : -1
    const step = stepHistory(sentTexts(conversation?.messages ?? []), from, up ? 'up' : 'down')
    if (step.position === from) return walking
    const shown = step.text ?? ''
    setWalk({ position: step.position, shown, chat: conversation?.id ?? '' })
    onDraft(shown)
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

  // The box grows with the text up to a limit; resetting first lets it shrink too.
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = '0px'
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`
  }, [draft])

  return (
    <>
      {menuOpen &&
        (slash.examples ? (
          <ExamplesMenu items={slash.items} index={slash.index} onPick={pick} />
        ) : (
          <SlashMenu items={slash.items} index={slash.index} onPick={pick} />
        ))}
      <label className="sr-only" htmlFor="messaggio">
        {labels.messaggio}
      </label>
      <textarea
        id="messaggio"
        ref={ref}
        rows={1}
        value={draft}
        placeholder={labels.chiedi}
        onChange={(event) => onDraft(event.target.value)}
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
            if (!canSend) return
            onSubmit()
          }
        }}
        className="max-h-44 w-full resize-none bg-transparent px-3 py-3 text-base leading-7 text-white outline-none placeholder:text-white/50 md:text-ui"
      />
    </>
  )
}

import { useEffect, useState } from 'react'
import { shownText } from '../../../../shared/passage'
import { useOpenChat } from './conversation'
import { findShown, markPassage, PASSAGE_DONE, PASSAGE_WORKING } from './passageMarks'
import { useOnChange } from '../common/useOnChange'

/** A passage selected in an answer, with where it is on the page. */
export type SelectedPassage = { text: string; messageId: string; range: Range }

/** Where a redo stands: being written, in place (with the old answer as `version`), or failed. */
type Redo =
  | { phase: 'working'; messageId: string }
  | { phase: 'done'; messageId: string; version: number; passage: string }
  | { phase: 'failed'; messageId: string }

/** @param phase - what to show next to the passage: «working», «done» or «failed», or nothing */
export type PassagePhase = Redo['phase'] | null

/**
 * «Rifai» on a selected passage, in place: the passage fades while the model writes it again, then the
 * new one is underlined with «Annulla» and «Va bene» beside it. «Annulla» is the same swap as picking the
 * earlier version of a redone answer.
 *
 * @returns the phase, and `start`, `undo` and `close`
 */
export function usePassageRedo() {
  const { conversation, busy } = useOpenChat()
  const [redo, setRedo] = useState<Redo | null>(null)
  const chatId = conversation?.id || ''

  /** Takes the buttons away; the marks follow in the effect below. */
  const close = () => setRedo(null)
  useEffect(() => {
    if (redo) return
    markPassage(PASSAGE_WORKING, null)
    markPassage(PASSAGE_DONE, null)
  }, [redo])
  // Another chat or a new answer ends it: the buttons would act on something no longer on screen.
  useOnChange(chatId, close)
  useOnChange(String(busy), () => {
    if (busy && redo?.phase === 'done') close()
  })

  // Once the new answer is drawn, the new passage is found in it and underlined.
  const content = conversation?.messages.find((item) => item.id === redo?.messageId)?.content
  useEffect(() => {
    if (redo?.phase !== 'done') return
    const root = document.querySelector(`[data-risposta="${CSS.escape(redo.messageId)}"] .markdown`)
    markPassage(PASSAGE_DONE, root ? findShown(root, shownText(redo.passage)) : null)
  }, [redo, content])

  /**
   * Asks the computer for the passage again.
   *
   * @param selected - the passage and where it is
   * @param fallback - what to do when it cannot be changed in place: ask in a new message, as before
   */
  async function start(selected: SelectedPassage, fallback: () => void) {
    const lume = window.lume
    if (!chatId || !selected.messageId || !lume.rifaiPezzo) return fallback()
    markPassage(PASSAGE_DONE, null)
    markPassage(PASSAGE_WORKING, selected.range)
    setRedo({ phase: 'working', messageId: selected.messageId })
    const result = await lume.rifaiPezzo(chatId, selected.messageId, selected.text).catch(() => null)
    markPassage(PASSAGE_WORKING, null)
    if (result?.ok)
      setRedo({ phase: 'done', messageId: selected.messageId, version: result.version, passage: result.passage })
    else if (result?.reason === 'notFound') {
      setRedo(null)
      fallback()
    } else setRedo({ phase: 'failed', messageId: selected.messageId })
  }

  /** Puts the old answer back. */
  function undo() {
    if (redo?.phase === 'done' && chatId) void window.lume.tieniVersione(chatId, redo.messageId, redo.version)
    close()
  }

  return { phase: (redo?.phase ?? null) as PassagePhase, start, undo, close }
}

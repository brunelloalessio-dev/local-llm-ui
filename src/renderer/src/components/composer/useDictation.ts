import { useEffect, useRef, useState } from 'react'
import { dictationState, startDictation } from '../../dictation'
import { useLanguage } from '../../language'
import { useMessageBox, useOpenChat } from '../chat/conversation'

/**
 * The microphone of the composer: what is heard is added to the message being written.
 * It goes off by itself when the model starts working or the composer leaves the screen.
 *
 * @param onProblem shows why dictation could not go on; called with an empty string when it starts
 * @returns listening, toggle (starts or stops), stop, and the piece heard in the last go with a way to forget it
 */
export function useDictation(onProblem: (problem: string) => void) {
  const { dettatura: labels } = useLanguage().testi
  const { draft, onDraft } = useMessageBox()
  const { busy } = useOpenChat()
  // How to stop the dictation in progress, and the text that was there when it started.
  const stopListening = useRef<(() => void) | null>(null)
  const dictationBase = useRef('')
  const [listening, setListening] = useState(false)
  // What was dictated in the last go, for the «Tidy up» chip.
  const [heard, setHeard] = useState('')

  /** Stops listening, if it was. */
  function stop() {
    stopListening.current?.()
    stopListening.current = null
    setListening(false)
  }

  /** The microphone button: starts the dictation, or stops it. */
  function toggle() {
    if (listening) {
      stop()
      return
    }
    // Dictation sends the whole phrase again as it improves: it is appended to what was there before.
    dictationBase.current = draft.trim()
    setHeard('')
    if (dictationState() === 'soon') {
      onProblem(labels.inArrivo)
      return
    }
    onProblem('')
    setListening(true)
    stopListening.current = startDictation(
      (heard) => {
        const piece = heard.replace(/\s+/g, ' ').trim()
        setHeard(piece)
        onDraft([dictationBase.current, piece].filter(Boolean).join(' '))
      },
      (problem) => {
        stopListening.current = null
        setListening(false)
        if (problem) onProblem(problem)
      },
      labels
    )
  }

  // Once a message is on its way the microphone goes off.
  useEffect(() => {
    if (!busy) return
    // oxlint-disable-next-line react/set-state-in-effect -- switches the microphone off, then says so
    stop()
  }, [busy])

  // ! Leaving the screen must not leave the microphone on.
  useEffect(() => () => stopListening.current?.(), [])

  return { listening, toggle, stop, heard, clearHeard: () => setHeard('') }
}

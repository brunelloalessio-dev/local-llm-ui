import { useEffect, useRef, useState } from 'react'
import { lastAnswer, TALK_START_WAIT_MS, type TalkPhase } from '../../../../shared/voiceTalk'
import { useLanguage } from '../../language'
import { isReading, onReadingChange, readAloud, stopReading } from '../../readAloud'
import { useMessageBox, useOpenChat } from '../chat/conversation'
import { useListen } from './useListen'
import { useLockedQuiet } from './useLockedQuiet'
import { useMicLevel } from './useMicLevel'
import { useTalkLevel } from './useTalkLevel'

/**
 * The hands-free loop of «Parla con Fioca»: it listens until the voice stays quiet, sends what was said,
 * waits for the answer, reads it aloud and listens again, until it is stopped.
 *
 * It uses what the chat already has: dictation, the normal sending, and «Read aloud». Nothing is sent
 * anywhere new.
 *
 * @returns the phase, the words heard, a problem to show, the voice level and phase as refs for the
 * drawing, and `stop`, which ends everything
 */
export function useTalk() {
  const { lingua } = useLanguage()
  const { onSend, onStop } = useMessageBox()
  const { busy, conversation } = useOpenChat()
  const messages = conversation?.messages
  const [phase, setPhase] = useState<TalkPhase>('listening')
  // The loop waits under the lock screen, and goes on when it is opened.
  const locked = useLockedQuiet()
  const [heard, setHeard] = useState('')
  const [problem, setProblem] = useState('')
  const level = useRef(0)
  const mic = useRef(0)
  const bump = useRef(0)
  const phaseRef = useRef<TalkPhase>('listening')
  // What the effects need to read without being rerun by it.
  const live = useRef({ onSend, onStop, busy, count: 0 })
  useEffect(() => {
    live.current = { onSend, onStop, busy, count: messages?.length ?? 0 }
  })
  const sentCount = useRef(0)
  const sawBusy = useRef(false)
  const spokenId = useRef('')

  useEffect(() => {
    phaseRef.current = phase
  }, [phase])
  const listening = phase === 'listening' && !problem && !locked
  useMicLevel(listening, mic)
  useTalkLevel(phaseRef, mic, bump, level)

  useListen(listening, {
    onWords: (words) => {
      setHeard(words)
      bump.current = 0.7
    },
    onSaid: (said) => {
      sentCount.current = live.current.count
      sawBusy.current = false
      live.current.onSend(said)
      setPhase('thinking')
    },
    onProblem: setProblem
  })

  // Thinking: when the model has finished, read the new answer; if it never starts, listen again.
  useEffect(() => {
    if (phase !== 'thinking') return
    if (busy) {
      sawBusy.current = true
      return
    }
    if (!sawBusy.current) {
      const timer = window.setTimeout(() => setPhase('listening'), TALK_START_WAIT_MS)
      return () => window.clearTimeout(timer)
    }
    if (locked) return
    const answer = messages ? lastAnswer(messages, sentCount.current) : null
    if (!answer) return setPhase('listening')
    setHeard('')
    spokenId.current = answer.id
    readAloud(answer.id, answer.content, lingua)
    setPhase('speaking')
  }, [phase, busy, messages, lingua, locked])

  // Speaking: when the reading ends, or never starts, listen again.
  useEffect(() => {
    if (phase !== 'speaking') return
    const id = spokenId.current
    const off = onReadingChange(() => {
      if (!isReading(id)) setPhase('listening')
    })
    // Nothing to read (an answer of only code) or a voice that never started: no change would be announced.
    const idle = window.setTimeout(() => {
      if (!isReading(id)) setPhase('listening')
    }, 1500)
    return () => {
      off()
      window.clearTimeout(idle)
    }
  }, [phase])

  // Leaving the screen ends what is going on, in any phase.
  useEffect(
    () => () => {
      stopReading()
      if (live.current.busy) live.current.onStop()
    },
    []
  )

  return { phase, heard, problem, level, phaseRef }
}

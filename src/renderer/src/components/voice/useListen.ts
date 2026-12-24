import { useEffect, useRef, useState } from 'react'
import { TESTI, type Lingua } from '../../../../shared/lingue/index'
import { TALK_SILENCE_MS } from '../../../../shared/voiceTalk'
import { startDictation } from '../../dictation'
import { useLanguage } from '../../language'

/** What a listening turn tells its owner. */
type Listening = {
  /** Everything heard so far in this turn, as it improves. */
  onWords: (words: string) => void
  /** What was said, once the voice has been quiet for a while. */
  onSaid: (said: string) => void
  /** Why listening could not go on. */
  onProblem: (problem: string) => void
}

/**
 * Listens with the dictation while `active`, and hands over what was said when the voice stays quiet.
 * If the recognition ends with nothing said (browsers end it by themselves), it starts again.
 *
 * @param active whether to listen
 * @param callbacks what to do with the words, the finished phrase and a problem
 * @param language the language to listen in; the one of the screen when missing
 */
export function useListen(active: boolean, callbacks: Listening, language?: Lingua): void {
  const { testi, lingua } = useLanguage()
  const { codice } = TESTI[language ?? lingua].dettatura
  const calls = useRef(callbacks)
  useEffect(() => {
    calls.current = callbacks
  })
  // Bumped to listen again when the recognition ended with nothing said.
  const [round, setRound] = useState(0)
  useEffect(() => {
    if (!active) return
    let alive = true
    let text = ''
    let timer = 0
    let again = 0
    /** Hands over what was said, or listens again if nothing was. */
    const finish = () => {
      if (!alive) return
      alive = false
      window.clearTimeout(timer)
      stopDictation()
      const said = text.replace(/\s+/g, ' ').trim()
      if (said) calls.current.onSaid(said)
      else again = window.setTimeout(() => setRound((value) => value + 1), 300)
    }
    let stopDictation: () => void = () => undefined
    stopDictation = startDictation(
      (words) => {
        // The program that listens may send a last word after it was told to stop.
        if (!alive) return
        text = words
        calls.current.onWords(words)
        window.clearTimeout(timer)
        timer = window.setTimeout(finish, TALK_SILENCE_MS)
      },
      (error) => {
        if (!alive) return
        if (error) {
          alive = false
          calls.current.onProblem(error)
          return
        }
        finish()
      },
      { ...testi.dettatura, codice }
    )
    return () => {
      alive = false
      window.clearTimeout(timer)
      window.clearTimeout(again)
      stopDictation()
    }
  }, [active, round, testi.dettatura, codice])
}

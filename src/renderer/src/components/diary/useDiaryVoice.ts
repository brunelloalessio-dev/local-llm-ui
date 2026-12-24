import { useEffect, useRef, useState } from 'react'
import { DIARY_SECONDS } from '../../../../shared/limits'
import { useLanguage } from '../../language'
import { earsClosing, earsEnded, earsOpen } from './diaryStore'

/**
 * Listens for two minutes at most and gives the words. ! Straight to the ears of the Mac, without the dictation of the
 * browser behind them: «the voice stays here» must be true also when they do not start.
 *
 * @returns whether it is listening, the seconds left, whether the microphone failed, `stop` and `start`, which takes what
 * to call with everything said since the start, as it improves
 */
export function useDiaryVoice() {
  const { codice: locale } = useLanguage().testi.dettatura
  const [left, setLeft] = useState<number | null>(null)
  const [failed, setFailed] = useState(false)
  const listening = left !== null
  const stopped = useRef(false)

  useEffect(() => {
    if (!listening) return
    const timer = window.setInterval(
      () => setLeft((seconds) => (seconds === null || seconds <= 1 ? null : seconds - 1)),
      1000
    )
    // ! Whatever ends it, the time, the button or the sheet that closes, the microphone goes off.
    return () => {
      window.clearInterval(timer)
      // ! Nothing to wait for when they ended by themselves.
      earsClosing()
      window.lume.voice?.stop()
    }
  }, [listening])

  return {
    listening,
    left: left ?? DIARY_SECONDS,
    failed,
    start: (onWords: (words: string) => void) => {
      setFailed(false)
      stopped.current = false
      setLeft(DIARY_SECONDS)
      earsOpen()
      /** The last word was said. */
      const ended = () => {
        earsEnded()
        setLeft(null)
      }
      void window.lume.voice
        ?.start(locale, (heard) => onWords(heard.replace(/\s+/g, ' ').trim()), ended)
        .catch(() => false)
        .then((started) => {
          if (started) return
          // Stopped before the microphone was on: nothing failed.
          if (!stopped.current) setFailed(true)
          ended()
        })
    },
    stop: () => {
      stopped.current = true
      setLeft(null)
    }
  }
}

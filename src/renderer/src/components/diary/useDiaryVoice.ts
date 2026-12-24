import { useEffect, useRef, useState } from 'react'
import { DIARY_SECONDS } from '../../../../shared/limits'
import { useLanguage } from '../../language'

/**
 * Listens for two minutes at most and gives the words. ! Straight to the ears of the Mac, without the dictation of the
 * browser behind them: «the voice stays here» must be true also when they do not start.
 *
 * @param onWords called with everything said since the start, as it improves
 * @returns whether it is listening, the seconds left, whether the microphone failed, `start` and `stop`
 */
export function useDiaryVoice(onWords: (words: string) => void) {
  const { codice: locale } = useLanguage().testi.dettatura
  const [left, setLeft] = useState<number | null>(null)
  const [failed, setFailed] = useState(false)
  const words = useRef(onWords)
  useEffect(() => {
    words.current = onWords
  })
  const listening = left !== null

  useEffect(() => {
    if (!listening) return
    const timer = window.setInterval(
      () => setLeft((seconds) => (seconds === null || seconds <= 1 ? null : seconds - 1)),
      1000
    )
    // ! Whatever ends it, the time, the button or the sheet that closes, the microphone goes off.
    return () => {
      window.clearInterval(timer)
      window.lume.voice?.stop()
    }
  }, [listening])

  return {
    listening,
    left: left ?? DIARY_SECONDS,
    failed,
    start: () => {
      setFailed(false)
      setLeft(DIARY_SECONDS)
      void window.lume.voice
        ?.start(
          locale,
          (heard) => words.current(heard.replace(/\s+/g, ' ').trim()),
          () => setLeft(null)
        )
        .catch(() => false)
        .then((started) => {
          if (started) return
          setFailed(true)
          setLeft(null)
        })
    },
    stop: () => setLeft(null)
  }
}

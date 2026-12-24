import { useEffect, useRef } from 'react'
import type { Lingua } from '../../../../shared/lingue/index'
import { useLanguage } from '../../language'
import { isReading, onReadingChange, readAloud, stopReading } from '../../readAloud'

/** How long a voice may take to begin before it is taken for silent. */
const START_MS = 1500

/**
 * Reads a text aloud and says when it is over, also when there is no voice to read it.
 *
 * @param id names this reading: another one, or null, stops it
 * @param text what to read
 * @param onEnd called once when it ends by itself
 * @param language the language of the text; the one of the screen when missing
 */
export function useSpoken(id: string | null, text: string, onEnd: () => void, language?: Lingua): void {
  const screen = useLanguage().lingua
  const lingua = language ?? screen
  const ended = useRef(onEnd)
  useEffect(() => {
    ended.current = onEnd
  })
  useEffect(() => {
    if (id === null) return
    let live = true
    /** Tells the owner, once. */
    const finish = () => {
      if (!live) return
      live = false
      ended.current()
    }
    readAloud(id, text, lingua)
    const off = onReadingChange(() => {
      if (!isReading(id)) finish()
    })
    const idle = window.setTimeout(() => {
      if (!isReading(id)) finish()
    }, START_MS)
    return () => {
      live = false
      off()
      window.clearTimeout(idle)
      stopReading()
    }
  }, [id, text, lingua])
}

import { useEffect, useState } from 'react'

/** Time between one word and the next, about the pace of a local model. */
const WORD_MS = 45

/**
 * Shows a text a word at a time, as an answer that is being written. With «Less motion» it is whole at once.
 *
 * @param text - the whole text; the caller gives another `key` to its component to start again
 * @returns the text so far, and whether it is all there
 * @example const { shown, done } = useTypedText('Con questa formula.')
 */
export function useTypedText(text: string): { shown: string; done: boolean } {
  const words = text.split(/(?<=\s)/)
  const total = words.length
  const [count, setCount] = useState(() => (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? total : 0))
  const done = count >= total
  useEffect(() => {
    if (done) return
    const timer = window.setTimeout(() => setCount((now) => now + 1), WORD_MS)
    return () => window.clearTimeout(timer)
  }, [count, done])
  return { shown: words.slice(0, count).join(''), done }
}

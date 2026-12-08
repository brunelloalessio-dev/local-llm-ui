import { useEffect, useRef, type UIEvent } from 'react'
import { useOpenChat } from './conversation'

/**
 * Keeps the messages at the bottom while an answer grows, until the reader scrolls up.
 *
 * @param query the searched text: while there is one the view stays where the search puts it
 * @returns the ref and the scroll handler of the scrolling element
 * @example const { scroller, onScroll } = useStickyScroll(query)
 */
export function useStickyScroll(query: string) {
  const { conversation, activity, streamingMessageId } = useOpenChat()
  const scroller = useRef<HTMLDivElement>(null)
  // Whether the view follows the bottom as the answer grows.
  const stick = useRef(true)
  // A single chase of the bottom, which carries on from one update to the next.
  const chaseFrame = useRef(0)
  const previousScroll = useRef(0)

  /** Glides towards the bottom, a fifth of what is left at each frame. Does nothing if already gliding. */
  function chase() {
    if (chaseFrame.current) return
    /** One step of the glide; it ends at the bottom or when the reader scrolls away. */
    const step = () => {
      const el = scroller.current
      const remaining = el ? el.scrollHeight - el.clientHeight - el.scrollTop : 0
      if (!el || !stick.current || remaining < 1) {
        chaseFrame.current = 0
        return
      }
      el.scrollTop += Math.max(1, remaining * 0.2)
      chaseFrame.current = requestAnimationFrame(step)
    }
    chaseFrame.current = requestAnimationFrame(step)
  }

  useEffect(() => () => cancelAnimationFrame(chaseFrame.current), [])

  useEffect(() => {
    const el = scroller.current
    if (!el || !stick.current || query) return
    // While the answer arrives the view glides to the bottom, without jumps. Opening a chat goes at once.
    if (streamingMessageId && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) chase()
    else el.scrollTop = el.scrollHeight
  }, [conversation?.messages, activity, streamingMessageId, query])

  /**
   * Notices whether the reader left the bottom or came back.
   *
   * @param event the scroll of the messages
   */
  function onScroll(event: UIEvent<HTMLDivElement>) {
    const el = event.currentTarget
    const remaining = el.scrollHeight - el.scrollTop - el.clientHeight
    // ! Only scrolling back up detaches from the bottom: a tall block that has just appeared does not count.
    if (remaining < 2) stick.current = true
    else if (el.scrollTop < previousScroll.current - 1) stick.current = false
    else if (remaining < 80) stick.current = true
    previousScroll.current = el.scrollTop
  }

  return { scroller, onScroll }
}

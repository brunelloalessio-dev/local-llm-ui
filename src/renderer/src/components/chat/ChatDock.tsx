import { useEffect, useRef } from 'react'
import { Composer } from '../composer/Composer'
import { useChatChoices, useOpenChat } from './conversation'
import { ChatNotices } from './ChatNotices'
import { Destination } from './Destination'
import { useContextUse } from './useContextUse'

/**
 * The composer and what sits around it: notices, and where the chat's data goes.
 *
 * @param props.shareNote outcome of sharing the chat
 * @param props.fileError why an attachment was refused, or empty
 * @returns the dock at the bottom of the chat
 */
export function ChatDock({ shareNote, fileError }: { shareNote: string; fileError: string }) {
  const { external } = useChatChoices()
  const { conversation } = useOpenChat()
  const { percent } = useContextUse()
  const web = conversation?.webSearch ?? false
  const dock = useRef<HTMLDivElement>(null)

  // On the phone the dock floats over the chat: its height goes to `--dock-height`, so the last answer
  // can always be scrolled above it, also when a notice makes the dock taller.
  useEffect(() => {
    const element = dock.current
    if (!element || typeof ResizeObserver === 'undefined') return
    const root = document.documentElement
    const observer = new ResizeObserver(() => root.style.setProperty('--dock-height', `${element.offsetHeight}px`))
    observer.observe(element)
    return () => {
      observer.disconnect()
      root.style.removeProperty('--dock-height')
    }
  }, [])

  return (
    <div ref={dock} className="phone-dock px-0 md:static md:bg-transparent md:px-4 md:pb-4">
      <div className="mx-auto w-full max-w-[760px]">
        <ChatNotices shareNote={shareNote} fileError={fileError} />
        <Composer />
        <Destination external={external} percent={percent} web={web} />
      </div>
    </div>
  )
}

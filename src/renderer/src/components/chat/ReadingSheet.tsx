import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../../language'
import { useOpenChat } from './conversation'
import { MarkdownView } from './MarkdownView'
import { READING_PREFIX, useRevisionPanel } from './revisionOpen'

/**
 * A long answer alone on the whole screen: a narrow column with bigger text and, when the answer has
 * headings, an index to jump between them (at the side, on top on a phone). It closes with the button
 * or Escape. No props: it reads which answer is open from the chat screen.
 *
 * ! The class sheet-panel tells the chat that a sheet is open, so its find shortcut stays off.
 *
 * @returns the sheet, or nothing when no answer is open
 */
export function ReadingSheet() {
  const words = useLanguage().testi.reading
  const { openId, setOpenId } = useRevisionPanel()
  const { conversation } = useOpenChat()
  const id = openId?.startsWith(READING_PREFIX) ? openId.slice(READING_PREFIX.length) : ''
  const message = conversation?.messages.find((item) => item.id === id)
  const text = message?.content ?? ''
  const article = useRef<HTMLDivElement>(null)
  const [headings, setHeadings] = useState<HTMLElement[]>([])

  useEffect(() => {
    setHeadings([...(article.current?.querySelectorAll<HTMLElement>('h1, h2, h3') ?? [])])
  }, [text])

  useEffect(() => {
    if (!message) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) setOpenId(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [message, setOpenId])

  if (!message) return null
  const indexed = headings.length > 1
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={words.title}
      className="sheet-panel app-no-drag fixed inset-0 z-50 flex flex-col bg-surface pt-[env(safe-area-inset-top)]"
    >
      <div className="flex justify-end px-4 pb-2 pt-10 md:pt-4">
        <button type="button" autoFocus onClick={() => setOpenId(null)} className="btn btn-outline">
          {words.close}
        </button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        {indexed && (
          <nav
            aria-label={words.index}
            className="flex shrink-0 gap-1 overflow-x-auto border-b border-white/10 px-3 pb-2 md:w-60 md:flex-col md:overflow-y-auto md:border-b-0 md:pl-6"
          >
            {headings.map((heading, index) => (
              <button
                key={index}
                type="button"
                onClick={() => heading.scrollIntoView({ block: 'start' })}
                className="shrink-0 rounded-lg px-2 py-1.5 text-left text-sm text-white/60 hover:bg-white/5 hover:text-white md:shrink"
              >
                {heading.textContent}
              </button>
            ))}
          </nav>
        )}
        <div className="selezionabile min-h-0 flex-1 overflow-y-auto px-5 pb-16">
          <div ref={article} className="mx-auto max-w-[640px] pt-4 text-ui leading-8 md:text-lg md:leading-9">
            <MarkdownView text={text} />
          </div>
        </div>
      </div>
    </div>
  )
}

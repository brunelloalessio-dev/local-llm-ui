import { useState, type FormEvent } from 'react'
import { ArrowUp, Headphones, X } from 'lucide-react'
import { useLanguage } from '../../language'
import { useChatCommands, useOpenChat } from '../chat/conversation'
import { Hint } from '../common/Hint'
import { useListeningHere } from './useListening'
import { MarkPassage } from './MarkPassage'
import { useSelectedPassage } from './useSelectedPassage'

/**
 * Under the document, once a sentence is selected: the sentence, a field to ask about it (proposal C of 23/12/2026)
 * and, on the page of a PDF, the colours to mark it. Sending closes the viewer and puts the question in the chat, with the sentence and its page.
 *
 * @param props.name the name of the document
 * @param props.onClose closes the viewer
 * @returns the bar, or nothing while no sentence is selected
 */
export function AskPassage({ name, onClose }: { name: string; onClose: () => void }) {
  const [passage, drop] = useSelectedPassage()
  const [question, setQuestion] = useState('')
  const { busy } = useOpenChat()
  const { onQuote } = useChatCommands()
  const { chat, listen } = useLanguage().testi
  const { viewer: words, explainRequest } = chat
  const listening = useListeningHere()

  if (!passage) return null
  const place = passage.page
    ? words.pageShort(passage.page)
    : passage.chapter
      ? words.chapterShort(passage.chapter)
      : ''
  /** Sends the question, or asks to explain the sentence when nothing was written. */
  const send = (event: FormEvent) => {
    event.preventDefault()
    if (busy) return
    const source = [name, place].filter(Boolean).join(', ')
    onQuote(`${question.trim() || explainRequest}\n\n> ${passage.text}\n> (${source})`)
    onClose()
  }
  return (
    <form onSubmit={send} className="border-t border-white/10 px-4 py-2">
      <div className="mx-auto max-w-2xl">
        <div className="flex items-center gap-2">
          <p className="min-w-0 flex-1 truncate text-xs text-white/70">
            «{passage.text}»{place && ` · ${place}`}
          </p>
          <Hint text={words.dropPassage}>
            <button type="button" className="btn-icon" aria-label={words.dropPassage} onClick={drop}>
              <X size={16} aria-hidden="true" />
            </button>
          </Hint>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <MarkPassage passage={passage} onDone={drop} />
          {listening && (
            <Hint text={listen.fromHere}>
              <button
                type="button"
                className="btn-icon"
                aria-label={listen.fromHere}
                onClick={() => {
                  listening.beginAt({
                    text: passage.text,
                    page: passage.page ?? passage.chapter,
                    before: passage.before
                  })
                  drop()
                }}
              >
                <Headphones size={16} aria-hidden="true" />
              </button>
            </Hint>
          )}
          <input
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder={words.askPlaceholder}
            aria-label={words.askPlaceholder}
            className="field min-w-40 flex-1"
          />
          <Hint text={words.askSend}>
            <button type="submit" className="btn-icon tono" aria-label={words.askSend} disabled={busy}>
              <ArrowUp size={18} aria-hidden="true" />
            </button>
          </Hint>
        </div>
      </div>
    </form>
  )
}

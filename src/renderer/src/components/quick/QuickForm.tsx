import { useEffect, useState } from 'react'
import { MarkdownView } from '../chat/MarkdownView'
import { Candle } from '../automations/Candle'
import { closeSplash } from '../../splash'
import { useLanguage } from '../../language'
import { quickMessage, type QuickKind } from '../../../../shared/quickPage'

/** The three buttons, in order. */
const KINDS: QuickKind[] = ['ask', 'summarize', 'translate']

/**
 * The form of the /rapido page: a big field, «Ask», «Summarize» and «Translate» under it, and the
 * answer below. The answer also stays in a new chat of the computer.
 *
 * @returns the page, full height
 */
export function QuickForm() {
  const { testi } = useLanguage()
  const texts = testi.quick
  const [text, setText] = useState('')
  const [answer, setAnswer] = useState('')
  const [error, setError] = useState('')
  const [waiting, setWaiting] = useState(false)
  useEffect(() => closeSplash(), [])
  useEffect(() => {
    document.title = texts.page.title
  }, [texts.page.title])

  /** Sends the text with the button's instruction and shows what comes back. */
  async function send(kind: QuickKind) {
    const question = text.trim()
    if (!question || waiting) return
    setAnswer('')
    setError('')
    setWaiting(true)
    try {
      const result = await window.lume.chiedi(quickMessage(kind, question))
      if (result.ok) setAnswer(result.answer)
      else setError(result.errore)
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : String(failure))
    } finally {
      setWaiting(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col gap-3 bg-surface px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] text-white">
      <textarea
        autoFocus
        value={text}
        rows={6}
        placeholder={texts.page.placeholder}
        aria-label={texts.page.placeholder}
        onChange={(event) => setText(event.target.value)}
        className="field min-h-40 resize-none"
      />
      <div className="flex gap-2">
        {KINDS.map((kind) => (
          <button
            key={kind}
            type="button"
            disabled={waiting || !text.trim()}
            onClick={() => void send(kind)}
            className={`btn flex-1 ${kind === 'ask' ? 'btn-solid' : 'btn-outline'}`}
          >
            {texts.page[kind]}
          </button>
        ))}
      </div>
      {waiting && (
        <p className="flex items-center gap-2 text-sm text-white/70">
          <span className="shrink-0 [&_svg]:h-6 [&_svg]:w-3" aria-hidden="true">
            <Candle lit />
          </span>
          {texts.waiting}
        </p>
      )}
      {answer && (
        <div className="rounded-xl bg-raised p-4 text-ui leading-6">
          <MarkdownView text={answer} streaming={false} />
        </div>
      )}
      {error && <p className="text-sm text-red-300">{error}</p>}
    </main>
  )
}

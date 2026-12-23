import { useState } from 'react'
import { AppWindow, Camera } from 'lucide-react'
import type { UiMessage } from '../../../../shared/types'
import { guideAt } from '../../../../shared/windowGuide'
import { useLatest } from '../../app/useLatest'
import { useLanguage } from '../../language'
import { forgetWindow, photographWindow, windowOf } from '../../windowPhotos'
import { useChatChoices, useOpenChat } from './conversation'
import { useSendWithPhotos } from './useSendWithPhotos'

/**
 * Under the last answer to «where do I click to…» (proposal A of 22/12/2026): «Done, what now?» photographs the same
 * window again, once, and asks for the next step; «I'm done» ends the guide.
 *
 * @param props.message the answer
 * @returns the card, or nothing when the answer is not about a photographed window
 */
export function GuideCard({ message }: { message: UiMessage }) {
  const { chat, allegati } = useLanguage().testi
  const words = chat.guide
  const { conversation, busy } = useOpenChat()
  const { external } = useChatChoices()
  const sendWithPhotos = useSendWithPhotos()
  const [state, setState] = useState<'ready' | 'taking' | 'gone' | 'over'>('ready')
  const openId = useLatest(conversation?.id)
  const guide = conversation ? guideAt(conversation.messages, message.id, windowOf) : null
  if (!guide || state === 'over') return null

  /** Takes the picture and sends it with the question. */
  async function next() {
    if (!guide) return
    const askedIn = conversation?.id
    setState('taking')
    const photo = await photographWindow(guide.window, allegati).catch(() => null)
    if (!photo) return setState('gone')
    setState('ready')
    // ! Another chat was opened meanwhile: the picture must not go there.
    if (openId.current !== askedIn) return
    sendWithPhotos(words.next, [photo])
  }

  return (
    <section className="answer-card" aria-label={words.title(guide.window.name)}>
      <p className="card-head">
        <AppWindow size={14} className="shrink-0" aria-hidden="true" />
        <span className="min-w-0 truncate">{words.title(guide.window.name)}</span>
        <span className="ml-auto shrink-0 tabular-nums">{words.step(guide.step)}</span>
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          className="btn btn-solid"
          disabled={busy || state === 'taking'}
          onClick={() => void next()}
        >
          <Camera size={14} aria-hidden="true" />
          {words.button}
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            forgetWindow(guide.window.id)
            setState('over')
          }}
        >
          {words.over}
        </button>
      </div>
      <p className={`mt-2 text-xs ${state === 'gone' ? 'text-red-300' : 'text-white/70'}`} role="status">
        {state === 'gone' ? words.gone : words.note}
      </p>
      {external && <p className="mt-1 text-xs text-amber-100/80">{words.online(external)}</p>}
    </section>
  )
}

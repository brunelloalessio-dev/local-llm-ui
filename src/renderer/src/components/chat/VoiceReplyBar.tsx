import { useState } from 'react'
import { messageText, whatsAppLink } from '../../../../shared/voiceReply'
import { useAnswer } from './answerView'
import { useChatCommands } from './conversation'
import { copyText, shareText } from './share'
import { useLanguage } from '../../language'

/**
 * Under the reply to a voice note: copy it, make it shorter or more formal, and from a phone share it. Fioca never
 * sends it. No props: it reads the answer around it.
 *
 * @returns the buttons, or nothing under any other answer
 */
export function VoiceReplyBar() {
  const { message, shown, streaming, latest, canRetry } = useAnswer()
  const { onRewriteLast } = useChatCommands()
  const words = useLanguage().testi.voiceReply
  const [copied, setCopied] = useState(false)
  if (!message.voiceReply || streaming || !shown.content) return null
  const text = messageText(shown.content)
  const phone = window.lume.kind === 'remote' && window.matchMedia('(max-width: 767px)').matches
  /** Copies the message, plain. */
  const copy = () => {
    if (!copyText(text)) return
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1400)
  }
  return (
    <div className="mt-3 space-y-2">
      <div className="flex flex-wrap gap-2" role="group" aria-label={words.title}>
        <button type="button" className="btn btn-solid" onClick={copy}>
          {copied ? words.copied : words.copy}
        </button>
        {canRetry && latest && (
          <>
            <button type="button" className="btn btn-outline" onClick={() => onRewriteLast('shorter')}>
              {words.shorter}
            </button>
            <button type="button" className="btn btn-outline" onClick={() => onRewriteLast('formal')}>
              {words.formal}
            </button>
          </>
        )}
        {/* ! On the home network the page has no share sheet: browsers keep it for HTTPS. There WhatsApp opens by its link. */}
        {phone &&
          (typeof navigator.share === 'function' ? (
            <button type="button" className="btn btn-outline" onClick={() => void shareText(text)}>
              {words.share}
            </button>
          ) : (
            <a className="btn btn-outline no-underline" href={whatsAppLink(text)}>
              {words.whatsApp}
            </a>
          ))}
      </div>
      <p className="text-xs text-white/70">{words.note}</p>
    </div>
  )
}

import { useState } from 'react'
import { Mail } from 'lucide-react'
import { MAIL_BODY_MAX } from '../../../../shared/limits'
import { addressesIn, mailLink, parseMail, type MailDraft } from '../../../../shared/mailDraft'
import { useLanguage } from '../../language'
import { CodeBlock } from './CodeBlock'
import { MailField } from './MailField'
import { copyText } from './share'

/**
 * A «mail» block of an answer (proposal A of 22/12/2026): recipient, subject and text to correct, then «Open in Mail»
 * or «Copy». Fioca never sends it. When the block cannot be read it stays plain code.
 *
 * @param props.code the JSON the model wrote
 * @returns the card, or the plain block
 */
export function MailBlock({ code }: { code: string }) {
  const words = useLanguage().testi.mail
  const [draft, setDraft] = useState<MailDraft | null>(() => parseMail(code))
  const [copied, setCopied] = useState(false)
  const [outcome, setOutcome] = useState<'opened' | 'pasted' | 'failed' | null>(null)
  if (!draft) return <CodeBlock code={code} lang="json" />

  const change = (part: Partial<MailDraft>) => {
    setOutcome(null)
    setDraft({ ...draft, ...part })
  }
  // Every piece between commas must be an address: one lost on the way would not get the mail.
  const pieces = draft.to.split(/[,;]/).filter((piece) => piece.trim())
  const wrong = pieces.length !== addressesIn(draft.to).length
  const openName = /Mac|iPhone|iPad/.test(navigator.platform) ? words.open : words.openOther

  /** Copies the text alone: recipient and subject have their own fields in any program. */
  function copy() {
    if (!draft || !copyText(draft.body)) return
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1400)
  }

  return (
    <section className="answer-card not-prose" aria-label={words.title}>
      <p className="card-head">
        <Mail size={14} aria-hidden="true" />
        {words.title}
      </p>
      <div className="mt-3 space-y-3">
        <MailField
          line={{
            label: words.to,
            value: draft.to,
            example: words.toHint,
            problem: wrong ? words.wrongTo : undefined
          }}
          onChange={(to) => change({ to })}
        />
        <MailField line={{ label: words.subject, value: draft.subject }} onChange={(subject) => change({ subject })} />
        <label className="block">
          <span className="mb-1 block text-xs text-white/70">{words.body}</span>
          <textarea
            className="field w-full resize-y"
            rows={Math.min(14, Math.max(5, draft.body.split('\n').length + 2))}
            maxLength={MAIL_BODY_MAX}
            value={draft.body}
            onChange={(event) => change({ body: event.target.value })}
          />
        </label>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {window.lume.openMail ? (
          <button
            type="button"
            className="btn btn-solid"
            onClick={() => void window.lume.openMail?.(draft).then(setOutcome, () => setOutcome('failed'))}
          >
            {openName}
          </button>
        ) : (
          // From another device the link opens the mail program of that device.
          <a className="btn btn-solid no-underline" href={mailLink(draft)}>
            {openName}
          </a>
        )}
        <button type="button" className="btn btn-outline" onClick={copy}>
          {copied ? words.copied : words.copy}
        </button>
      </div>
      <p className={`mt-2 text-xs ${outcome === 'failed' ? 'text-red-300' : 'text-white/70'}`} role="status">
        {outcome ? words[outcome] : words.note}
      </p>
    </section>
  )
}

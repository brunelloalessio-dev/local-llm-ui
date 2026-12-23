import { FileText } from 'lucide-react'
import { LETTER_ADDRESS_MAX, LETTER_BODY_MAX, LETTER_LINE_MAX } from '../../../../shared/limits'
import { useLanguage } from '../../language'
import { CodeBlock } from './CodeBlock'
import { LetterActions } from './LetterActions'
import { LetterField } from './LetterField'
import { LetterKeepSender } from './LetterKeepSender'
import { useLetter } from './useLetter'

/**
 * A «lettera» block of an answer (proposal A of 22/12/2026): every part of the letter to correct, what is still to
 * write by hand, the last day to send it when it ends a contract attached to the chat, and the buttons that save it.
 *
 * @param props.code the JSON of the letter
 * @param props.trusted true when Fioca wrote it from the documents: its numbers are not to be doubted
 * @returns the card, or plain code when it cannot be read
 */
export function LetterBlock({ code, trusted }: { code: string; trusted?: boolean }) {
  const words = useLanguage().testi.letter
  const card = useLetter(code, trusted ? code : '')
  if (!card) return <CodeBlock code={code} lang="json" />
  const { letter, gaps, deadline, change } = card
  const line = { most: LETTER_LINE_MAX }
  const address = { most: LETTER_ADDRESS_MAX, rows: 3 }
  return (
    <section className="answer-card not-prose" aria-label={words.title}>
      <p className="card-head">
        <FileText size={14} aria-hidden="true" />
        {words.title}
      </p>
      <div className="mt-3 space-y-3">
        <div>
          <LetterField
            part={{
              label: words.sender,
              value: letter.sender,
              example: words.senderHint,
              gap: gaps.sender && words.noSender,
              ...address
            }}
            onChange={(sender) => change({ sender })}
          />
          {window.lume.sender && (
            <LetterKeepSender sender={letter.sender} kept={card.keptSender} onKept={card.setKept} />
          )}
        </div>
        <LetterField
          part={{
            label: words.recipient,
            value: letter.recipient,
            example: words.recipientHint,
            gap: gaps.recipient && words.noRecipient,
            ...address
          }}
          onChange={(recipient) => change({ recipient })}
        />
        <div className="grid grid-cols-5 gap-2 [&>:first-child]:col-span-2 [&>:last-child]:col-span-3">
          <LetterField
            part={{ label: words.place, value: letter.place, ...line }}
            onChange={(place) => change({ place })}
          />
          <LetterField
            part={{ label: words.date, value: letter.date, ...line }}
            onChange={(date) => change({ date })}
          />
        </div>
        <LetterField
          part={{ label: words.subject, value: letter.subject, ...line }}
          onChange={(subject) => change({ subject })}
        />
        <LetterField
          part={{
            label: words.body,
            value: letter.body,
            most: LETTER_BODY_MAX,
            rows: Math.min(16, Math.max(6, letter.body.split('\n').length + 3)),
            gap: gaps.number && words.noNumber
          }}
          onChange={(body) => change({ body })}
        />
        <LetterField
          part={{ label: words.closing, value: letter.closing, ...line }}
          onChange={(closing) => change({ closing })}
        />
      </div>
      {gaps.unsure && <p className="mt-3 text-xs text-amber-100/80">{words.unsure}</p>}
      {deadline && (
        <p className={`mt-3 text-sm ${deadline.past ? 'text-amber-100/80' : 'text-white'}`}>
          {(deadline.past ? words.sendByPast : words.sendBy)(deadline.by, deadline.notice, deadline.expiry)}
        </p>
      )}
      <LetterActions letter={letter} />
    </section>
  )
}

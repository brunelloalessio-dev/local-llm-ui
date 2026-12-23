import { useState } from 'react'
import { Contact as ContactIcon } from 'lucide-react'
import { contactFile, contactFileName, parseContact, type Contact } from '../../../../shared/contact'
import { useLanguage } from '../../language'
import { DragHint } from '../common/DragHint'
import { saveFile } from '../common/saveFile'
import { CodeBlock } from './CodeBlock'
import { ContactField, type ContactLine } from './ContactField'
import { copyText } from './share'

/**
 * A «contatto» block of an answer: the details of a person or a company, to correct and download as a contact that
 * the phone and the address book open. When the block cannot be read it stays plain code.
 *
 * @param props.code the JSON the model wrote
 * @returns the card, or the plain block
 */
export function ContactBlock({ code }: { code: string }) {
  const words = useLanguage().testi.contact
  const [contact, setContact] = useState<Contact | null>(() => parseContact(code))
  const [copied, setCopied] = useState(false)
  if (!contact) return <CodeBlock code={code} lang="json" />

  const change = (part: Partial<Contact>) => setContact({ ...contact, ...part })
  // The usual fields are always there to fill in; the others only when something was read.
  const first = parseContact(code)
  const phones = contact.phones.length ? contact.phones : ['']
  const lines: [string, ContactLine, (value: string) => void][] = [
    ['name', { kind: 'text', label: words.name, value: contact.name }, (name) => change({ name })],
    ...(['company', 'role'] as const)
      .filter((key) => first?.[key])
      .map((key): [string, ContactLine, (value: string) => void] => [
        key,
        { kind: 'text', label: words[key], value: contact[key] },
        (value) => change({ [key]: value })
      ]),
    ...phones.map((phone, place): [string, ContactLine, (value: string) => void] => [
      `phone${place}`,
      { kind: 'phone', label: words.phone, value: phone },
      (value) => change({ phones: phones.map((one, index) => (index === place ? value : one)) })
    ]),
    ['email', { kind: 'email', label: words.email, value: contact.email }, (email) => change({ email })],
    ...(['address', 'site'] as const)
      .filter((key) => first?.[key])
      .map((key): [string, ContactLine, (value: string) => void] => [
        key,
        { kind: 'text', label: words[key], value: contact[key].replace(/\s*\n\s*/g, ', ') },
        (value) => change({ [key]: value })
      ])
  ]
  const empty = !lines.some(([, line]) => line.value.trim())

  /** Copies the fields as lines of text. */
  function copy() {
    const text = lines
      .map(([, line]) => line.value.trim())
      .filter(Boolean)
      .join('\n')
    if (!copyText(text)) return
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1400)
  }

  return (
    <section className="answer-card not-prose" aria-label={words.title}>
      <p className="card-head">
        <ContactIcon size={14} aria-hidden="true" />
        {words.title}
      </p>
      <div className="mt-3 space-y-3">
        {lines.map(([key, line, onChange]) => (
          <ContactField key={key} line={line} onChange={onChange} />
        ))}
      </div>
      <p className="mt-3 text-xs text-white/70">{words.hint}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <DragHint name={contactFileName(contact)} content={() => (empty ? null : contactFile(contact))}>
          <button
            type="button"
            className="btn btn-solid"
            disabled={empty}
            onClick={() => saveFile(contactFile(contact), 'text/vcard;charset=utf-8', contactFileName(contact))}
          >
            {words.save}
          </button>
        </DragHint>
        <button type="button" className="btn btn-outline" disabled={empty} onClick={copy}>
          {copied ? words.copied : words.copy}
        </button>
      </div>
    </section>
  )
}

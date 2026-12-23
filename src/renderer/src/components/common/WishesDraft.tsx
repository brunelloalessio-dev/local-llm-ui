import { useState } from 'react'
import type { Birthday } from '../../../../shared/birthdays'
import { useLanguage } from '../../language'

/**
 * «Write wishes» under a birthday: a short draft to correct and copy. No model writes it, and nothing is sent.
 *
 * @param props.person who they are for
 * @returns the button, or the draft once it is open
 */
export function WishesDraft({ person }: { person: Pick<Birthday, 'name' | 'age'> }) {
  const words = useLanguage().testi.birthdays
  const drafts = words.wishes(person.name.split(' ')[0], person.age)
  const [at, setAt] = useState<number | null>(null)
  const [text, setText] = useState('')
  const [copied, setCopied] = useState(false)

  /** Shows a draft in place of the one there. */
  const show = (index: number) => {
    setAt(index)
    setText(drafts[index])
    setCopied(false)
  }

  if (at === null)
    return (
      <button
        type="button"
        className="btn btn-ghost -ml-3"
        aria-label={words.writeTo(person.name)}
        onClick={() => show(0)}
      >
        {words.write}
      </button>
    )
  return (
    <div className="my-2 space-y-2">
      <textarea
        value={text}
        rows={2}
        aria-label={words.draft}
        onChange={(event) => {
          setText(event.target.value)
          setCopied(false)
        }}
        className="field w-full"
      />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="btn btn-outline"
          onClick={() => void navigator.clipboard.writeText(text).then(() => setCopied(true))}
        >
          {copied ? words.copied : words.copy}
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => show((at + 1) % drafts.length)}>
          {words.another}
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => setAt(null)}>
          {words.close}
        </button>
      </div>
      <p className="text-xs text-white/70">{words.note}</p>
    </div>
  )
}

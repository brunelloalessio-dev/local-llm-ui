import { useState } from 'react'
import { useLanguage } from '../../language'

/**
 * A field where to write a recovery phrase one already has, and the button that uses it. It serves both
 * to restore encrypted copies here and to open chats that wait for their key.
 *
 * @param props.label text of the button
 * @param props.onDone called once the phrase has been accepted
 * @returns the field, the button and the error, if any
 */
export function PhraseForm({ label, onDone }: { label: string; onDone: () => void }) {
  const words = useLanguage().testi.encryption
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  /** Sends the phrase to the computer, which checks it. */
  const send = async () => {
    setBusy(true)
    setError('')
    const result = await window.lume.encryption.usePhrase(text)
    setBusy(false)
    if (result.ok) onDone()
    else setError(result.errore)
  }

  return (
    <div className="space-y-2">
      <textarea
        value={text}
        onChange={(event) => setText(event.target.value)}
        rows={3}
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        aria-label={words.useTitle}
        className="field w-full resize-none"
      />
      <button type="button" className="btn btn-outline" disabled={busy || !text.trim()} onClick={() => void send()}>
        {busy ? words.working : label}
      </button>
      {error && <p className="text-xs text-red-300">{error}</p>}
    </div>
  )
}

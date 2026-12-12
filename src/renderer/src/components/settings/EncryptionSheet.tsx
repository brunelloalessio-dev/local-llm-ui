import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { NewPhrase } from '../../../../shared/encryption'
import { useLanguage } from '../../language'
import { PhraseWords } from './PhraseWords'
import { SavePhraseButton } from './SavePhraseButton'

/**
 * The sheet that turns encryption on, in three steps: the twelve words with Copy and Print, two words to
 * write again, and the last «I saved the phrase: encrypt now». Nothing is encrypted before the third step.
 * It sits over the Settings sheet, so Escape closes only this one.
 *
 * @param props.onClose closes the sheet without encrypting
 * @param props.onDone called once the chats are encrypted
 * @returns the sheet, drawn at the end of the page
 */
export function EncryptionSheet({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const words = useLanguage().testi.encryption
  const [phrase, setPhrase] = useState<NewPhrase | null>(null)
  const [step, setStep] = useState(1)
  const [answers, setAnswers] = useState<[string, string]>(['', ''])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const close = useRef(onClose)
  close.current = onClose

  useEffect(() => {
    void window.lume.encryption.newPhrase().then(setPhrase)
    /**
     * Escape closes this sheet only: the capture comes before the Settings sheet hears the key.
     *
     * @param event the key pressed
     */
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      close.current()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])

  /** Checks the two words before the last step: the computer checks them again when encrypting. */
  const checkWords = () => {
    if (!phrase) return
    const right = phrase.check.every(
      (place, at) => answers[at].trim().toLowerCase() === phrase.words[place - 1].toLowerCase()
    )
    setError(right ? '' : words.wrongWords)
    if (right) setStep(3)
  }

  /** Encrypts, and closes on success. */
  const encrypt = async () => {
    setBusy(true)
    setError('')
    const result = await window.lume.encryption.enable(answers)
    setBusy(false)
    if (result.ok) onDone()
    else setError(result.errore)
  }

  const title = [words.phraseTitle, words.checkTitle, words.readyTitle][step - 1]
  return createPortal(
    <div
      className="sheet-shade fixed inset-0 z-60 flex items-end justify-center bg-black/70 p-3 sm:items-center sm:p-6"
      onMouseDown={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="sheet-panel app-no-drag max-h-[min(680px,92dvh)] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-white/10 bg-raised p-5 shadow-2xl sm:rounded-2xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <p className="text-xs text-white/50">{words.stepOf(step)}</p>
        <h2 className="mb-1 text-lg font-semibold">{title}</h2>
        {step === 1 && (
          <>
            <p className="mb-3 text-sm leading-6 text-white/70">{words.phraseNote}</p>
            {phrase && <PhraseWords words={phrase.words} />}
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-outline"
                disabled={!phrase}
                onClick={() =>
                  void navigator.clipboard.writeText(phrase?.words.join(' ') ?? '').then(() => setCopied(true))
                }
              >
                {copied ? words.copied : words.copy}
              </button>
              <button type="button" className="btn btn-outline" disabled={!phrase} onClick={() => window.print()}>
                {words.print}
              </button>
              <SavePhraseButton words={phrase?.words ?? []} />
            </div>
          </>
        )}
        {step === 2 && phrase && (
          <>
            <p className="mb-3 text-sm leading-6 text-white/70">{words.checkNote}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {phrase.check.map((place, at) => (
                <label key={place} className="block text-sm text-white/70">
                  {words.wordAt(place)}
                  <input
                    value={answers[at]}
                    autoFocus={at === 0}
                    autoCapitalize="off"
                    autoComplete="off"
                    spellCheck={false}
                    onChange={(event) =>
                      setAnswers((now) => (at === 0 ? [event.target.value, now[1]] : [now[0], event.target.value]))
                    }
                    onKeyDown={(event) => event.key === 'Enter' && checkWords()}
                    className="field mt-1 w-full"
                  />
                </label>
              ))}
            </div>
          </>
        )}
        {step === 3 && <p className="text-sm leading-6 text-amber-100/80">{words.readyNote}</p>}
        {error && <p className="mt-3 text-xs text-red-300">{error}</p>}
        <div className="mt-5 flex justify-between gap-2">
          <button
            type="button"
            className="btn btn-ghost"
            disabled={busy}
            onClick={() => (step === 1 ? onClose() : setStep(step - 1))}
          >
            {step === 1 ? words.cancel : words.back}
          </button>
          {step === 1 && (
            <button type="button" className="btn btn-solid" disabled={!phrase} onClick={() => setStep(2)}>
              {words.next}
            </button>
          )}
          {step === 2 && (
            <button
              type="button"
              className="btn btn-solid"
              disabled={answers.some((answer) => !answer.trim())}
              onClick={checkWords}
            >
              {words.next}
            </button>
          )}
          {step === 3 && (
            <button type="button" className="btn btn-solid btn-lg" disabled={busy} onClick={() => void encrypt()}>
              {busy ? words.working : words.confirm}
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  )
}

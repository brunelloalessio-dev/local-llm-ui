import { useEffect, useState } from 'react'
import type { TranslateState } from '../../../../shared/translate/api'
import { useLanguage } from '../../language'

/**
 * The translation of a document, as it goes on in the computer.
 *
 * @returns its state (null until it is known), the language picked, how the saving went, and what the buttons do
 */
export function useTranslateDocument() {
  const { lingua } = useLanguage()
  const api = window.lume.translate
  const [state, setState] = useState<TranslateState | null>(null)
  const [picked, setPicked] = useState(lingua === 'en' ? 'it' : 'en')
  const [outcome, setOutcome] = useState<'' | 'saved' | 'notSaved'>('')

  useEffect(() => {
    void api?.state().then(setState)
    return api?.onState(setState)
  }, [api])

  // One left halfway goes on in its language.
  const language = state?.phase === 'ready' || !state?.language ? picked : state.language
  return {
    state,
    language,
    setLanguage: setPicked,
    outcome,
    pick: () => {
      setOutcome('')
      void api?.pick().then(setState)
    },
    start: () => void api?.start(language).then(setState),
    stop: () => void api?.stop().then(setState),
    save: () =>
      void api?.save().then(({ ok, canceled }) => {
        if (!canceled) setOutcome(ok ? 'saved' : 'notSaved')
      })
  }
}

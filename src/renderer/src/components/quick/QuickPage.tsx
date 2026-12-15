import { useEffect, useState } from 'react'
import { Connect } from '../onboarding/Connect'
import { QuickForm } from './QuickForm'
import { LanguageContext } from '../../language'
import { linguaDa } from '../../../../shared/lingue/index'

/**
 * The page /rapido: one field and three buttons, meant for the Home screen of the phone, where a
 * question is quicker than opening the whole interface. It finds the computer like the full page.
 * The language is the device's until the computer says the one chosen in the Settings.
 *
 * @returns the connection screen until the computer is found, then the form
 */
export function QuickPage() {
  const [ready, setReady] = useState(() => Boolean(window.lume))
  const [language, setLanguage] = useState(() => linguaDa('auto', navigator.language))
  useEffect(() => {
    if (!ready) return
    void window.lume
      .getState()
      .then((state) => setLanguage(linguaDa(state.settings.lingua, navigator.language)))
      .catch(() => {})
  }, [ready])
  return (
    <LanguageContext.Provider value={language}>
      {ready ? <QuickForm /> : <Connect onFound={() => setReady(true)} />}
    </LanguageContext.Provider>
  )
}

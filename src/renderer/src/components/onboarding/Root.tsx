import { useState } from 'react'
import App from '../../App'
import { Connect } from './Connect'
import { LockedChats } from './LockedChats'
import { linguaDa } from '../../../../shared/lingue/index'
import { LanguageContext } from '../../language'

/**
 * The top of the interface: the app, or the search for the computer when there is no bridge yet.
 *
 * @returns Connect until connected, then App
 */
export function Root() {
  const [ready, setReady] = useState(() => Boolean(window.lume))
  if (ready)
    return (
      <LockedChats>
        <App />
      </LockedChats>
    )
  // Before reaching the computer there are no settings: the language is that of this device.
  return (
    <LanguageContext.Provider value={linguaDa('auto', navigator.language)}>
      <Connect onFound={() => setReady(true)} />
    </LanguageContext.Provider>
  )
}

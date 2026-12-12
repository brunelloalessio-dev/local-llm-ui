import { useEffect, useState, type ReactNode } from 'react'
import { linguaDa } from '../../../../shared/lingue/index'
import { LanguageContext } from '../../language'
import { LockedPage } from './LockedPage'

/**
 * The page shown instead of Fioca when the chats on disk are encrypted and this computer has no key for
 * them: only the recovery phrase opens them. In the window only; the phone never asks for the phrase.
 *
 * @param props.children the app, shown once the chats are open (or were never locked)
 * @returns the app, or the page that asks for the phrase
 */
export function LockedChats({ children }: { children: ReactNode }) {
  const [locked, setLocked] = useState<boolean | null>(window.lume.kind === 'remote' ? false : null)

  useEffect(() => {
    if (locked === null) void window.lume.encryption.status().then((status) => setLocked(status.locked))
  }, [locked])

  if (locked === false) return children
  if (locked === null) return null
  // The settings are inside the locked chats: the language is that of this computer.
  return (
    <LanguageContext.Provider value={linguaDa('auto', navigator.language)}>
      <LockedPage onOpen={() => setLocked(false)} />
    </LanguageContext.Provider>
  )
}

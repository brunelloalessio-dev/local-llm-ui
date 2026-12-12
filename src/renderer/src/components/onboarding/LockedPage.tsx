import { useLanguage } from '../../language'
import { PhraseForm } from '../settings/PhraseForm'

/**
 * The page itself: title, why, and the field for the phrase. Once it is accepted the app opens on the
 * chats just unlocked.
 *
 * @param props.onOpen called once the phrase has opened the chats
 *
 * @returns the centred page
 */
export function LockedPage({ onOpen }: { onOpen: () => void }) {
  const words = useLanguage().testi.encryption
  return (
    <main className="grid h-full place-items-center p-6">
      <div className="w-full max-w-md space-y-3">
        <h1 className="text-2xl font-semibold">{words.lockedTitle}</h1>
        <p className="text-sm leading-6 text-white/70">{words.lockedNote}</p>
        <PhraseForm label={words.open} onDone={onOpen} />
      </div>
    </main>
  )
}

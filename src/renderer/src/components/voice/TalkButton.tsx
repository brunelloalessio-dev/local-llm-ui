import { AudioLines } from 'lucide-react'
import { useState } from 'react'
import { dictationState } from '../../dictation'
import { useLanguage } from '../../language'
import { useOpenChat } from '../chat/conversation'
import { flagLook } from '../composer/flagLook'
import { Hint } from '../common/Hint'
import { TalkScreen } from './TalkScreen'

/**
 * The button in the composer that starts «Parla con Fioca», and the full screen it opens.
 *
 * @returns the button, hidden where dictation can never work
 */
export function TalkButton() {
  const { button } = useLanguage().testi.talk
  const { busy } = useOpenChat()
  const [open, setOpen] = useState(false)
  if (dictationState() !== 'ready') return null
  return (
    <>
      <Hint text={button.help}>
        <button {...flagLook(open, true)} aria-label={button.name} disabled={busy} onClick={() => setOpen(true)}>
          <AudioLines size={16} strokeWidth={1.75} />
        </button>
      </Hint>
      {open && <TalkScreen onClose={() => setOpen(false)} />}
    </>
  )
}

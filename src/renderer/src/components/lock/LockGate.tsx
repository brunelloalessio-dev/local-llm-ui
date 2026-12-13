import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import * as Dialog from '@radix-ui/react-dialog'
import { Fingerprint } from 'lucide-react'
import { useLanguage } from '../../language'
import { Mark } from '../common/Mark'
import { setScreenLocked } from '../common/screenLock'

/**
 * The veil over the whole window while Fioca is locked: blurred chats behind, the candle, and one
 * button that asks the Mac for Touch ID. Only the window of the computer has a lock; elsewhere it shows nothing.
 * The rest of the page is made inert, so the keyboard cannot reach the chats underneath. No props.
 *
 * @returns the veil, or nothing
 */
export function LockGate() {
  const t = useLanguage().testi.lock.screen
  const lock = window.lume.lock
  // null until the computer has answered: the page stays covered, so a locked start never flashes the chats.
  const [locked, setLocked] = useState<boolean | null>(lock ? null : false)
  const [failed, setFailed] = useState(false)
  const button = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!lock) return undefined
    void lock.state().then((state) => setLocked(state.locked))
    return lock.onChange((value) => {
      setLocked(value)
      setFailed(false)
    })
  }, [lock])

  useEffect(() => {
    const root = document.getElementById('root')
    if (!root) return undefined
    // Dialogs and shortcuts stay quiet under the veil.
    setScreenLocked(locked !== false)
    if (locked !== false) root.setAttribute('inert', '')
    else root.removeAttribute('inert')
    if (locked) button.current?.focus()
    return () => root.removeAttribute('inert')
  }, [locked])

  if (locked === false || !lock) return null
  // A dialog of its own, not a `Modal`: those draw nothing while locked, and this one cannot be closed.
  return createPortal(
    <Dialog.Root open>
      <Dialog.Content
        asChild
        aria-label={t.title}
        onEscapeKeyDown={(event) => event.preventDefault()}
        onPointerDownOutside={(event) => event.preventDefault()}
      >
        <div className="fixed inset-0 z-60 grid place-items-center bg-surface/70 backdrop-blur-2xl">
          {locked && (
            <div className="flex max-w-sm flex-col items-center gap-4 px-6 text-center">
              <Mark size={56} lit />
              <h2 className="text-2xl text-white">{t.title}</h2>
              <p className="text-sm text-white/70">{t.text}</p>
              <button
                ref={button}
                type="button"
                className="btn btn-solid btn-lg"
                onClick={() => void lock.unlock().then((ok) => setFailed(!ok))}
              >
                <Fingerprint size={18} aria-hidden="true" />
                {t.unlock}
              </button>
              {failed && <p className="text-sm text-red-300">{t.failed}</p>}
            </div>
          )}
        </div>
      </Dialog.Content>
    </Dialog.Root>,
    document.body
  )
}

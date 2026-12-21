import { useState } from 'react'
import { X } from 'lucide-react'
import { HOME_HINT_KEY, showsHomeHint } from '../../../../shared/homeHint'
import { useLanguage } from '../../language'
import { Hint } from '../common/Hint'

/**
 * A hint to add Fioca to the Home screen, only on iPhone and iPad, in the browser. Its cross puts it
 * away for a month, on this phone only.
 *
 * @returns the line, or null elsewhere, when already opened from the icon and while put away
 */
export function HomeScreenHint() {
  const labels = useLanguage().testi.chat
  // Read once: neither the device nor how the page was opened changes while it is on screen.
  const [show, setShow] = useState(() => {
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent)
    const installed =
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true
    // In the browser window.lume exists too: it is the bridge to the computer.
    if (!ios || installed || window.lume?.kind !== 'remote') return false
    return showsHomeHint(localStorage.getItem(HOME_HINT_KEY), Date.now())
  })

  /** Puts the hint away and remembers when. */
  function close() {
    localStorage.setItem(HOME_HINT_KEY, String(Date.now()))
    setShow(false)
  }

  if (!show) return null
  return (
    <div className="flex items-center gap-1 bg-raised pl-4 pr-1 text-xs leading-4 text-white/70 md:hidden">
      <p className="min-w-0 flex-1 py-2">{labels.homeScreen}</p>
      <Hint text={labels.homeScreenClose}>
        <button type="button" className="btn-icon shrink-0" aria-label={labels.homeScreenClose} onClick={close}>
          <X size={16} aria-hidden="true" />
        </button>
      </Hint>
    </div>
  )
}

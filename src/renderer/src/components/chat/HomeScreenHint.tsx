import { useState } from 'react'
import { useLanguage } from '../../language'

/**
 * A hint to add Fioca to the Home screen, only on iPhone and iPad, in the browser.
 *
 * @returns the line, or null elsewhere and when already opened from the icon
 */
export function HomeScreenHint() {
  const labels = useLanguage().testi.chat
  // Read once: neither the device nor how the page was opened changes while it is on screen.
  const [show] = useState(() => {
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent)
    const installed =
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true
    // In the browser window.lume exists too: it is the bridge to the computer.
    return ios && !installed && window.lume?.kind === 'remote'
  })

  if (!show) return null
  return (
    <p className="bg-[#141414] px-4 py-2 text-center text-[12px] leading-4 text-white/55 md:hidden">
      {labels.homeScreen}
    </p>
  )
}

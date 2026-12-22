// The window the small one is asked about: photographed with a click, then again at every step of the guide.
import { useRef, useState } from 'react'
import { TESTI, type Lingua } from '../../../../shared/lingue/index'
import { externalService } from '../../../../shared/modelLocation'
import type { PhotoWindow } from '../../../../shared/windowGuide'
import { photographWindow } from '../../windowPhotos'

/** After this long the small window opens empty again, guide or not. */
const GUIDE_MS = 30 * 60_000

/** Where the photo is: `ready` to leave with the question, or `sent` in the guide under way. */
type Shot = { window: PhotoWindow; photo: string; state: 'ready' | 'sent'; at: number }

/**
 * Photographs a window for the question of the small window. The first offered is the one in front, which is the one
 * being looked at when the small window came up.
 *
 * @param language - the language of the window
 * @returns the photo, what went wrong, where it would go, and what takes, changes or drops it
 */
export function useQuickGuide(language: Lingua) {
  const words = TESTI[language]
  const [shot, setShot] = useState<Shot | null>(null)
  const [problem, setProblem] = useState('')
  const [online, setOnline] = useState<string | null>(null)
  // The place in the list of the window shown: «Another» goes on from there.
  const place = useRef(0)

  /** Photographs a window. @returns the photo, or null when it is gone */
  async function shoot(window: PhotoWindow, state: Shot['state']): Promise<string | null> {
    const photo = await photographWindow(window, words.allegati).catch(() => null)
    if (photo) setShot({ window, photo, state, at: Date.now() })
    setProblem(photo ? '' : words.casella.windowPhoto.gone)
    return photo
  }

  /** Offers the window in front, or the one after the one shown. @param step - 0 for the first, 1 for another */
  async function pick(step: 0 | 1): Promise<void> {
    const list = await window.lume.windowPhoto?.list().catch(() => null)
    if (list?.status !== 'ok') return setProblem(words.casella.windowPhoto[list?.status ?? 'failed'])
    if (!list.windows.length) return setProblem(words.casella.windowPhoto.none)
    place.current = step ? (place.current + 1) % list.windows.length : 0
    const { settings } = await window.lume.getState()
    setOnline(externalService(settings, settings.defaultModel))
    const { id, name } = list.windows[place.current]
    await shoot({ id, name }, 'ready')
  }

  return {
    /** Missing on Linux, where no window can be photographed. */
    can: Boolean(window.lume.windowPhoto),
    shot,
    problem,
    online,
    pick,
    /** Takes the same window again, for the next step. */
    again: () => (shot ? shoot(shot.window, 'sent') : Promise.resolve(null)),
    /** The photo has left with a question: the guide is under way. */
    sent: () => setShot((now) => now && { ...now, state: 'sent' }),
    drop: () => {
      setShot(null)
      setProblem('')
    },
    /** Whether the small window should come back as it was left, half way through a guide. */
    underWay: () => shot?.state === 'sent' && Date.now() - shot.at < GUIDE_MS
  }
}

export type QuickGuide = ReturnType<typeof useQuickGuide>

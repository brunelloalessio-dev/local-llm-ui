// The window the small one is asked about: photographed with a click, then again at every step of the guide.
import { useRef, useState } from 'react'
import { TESTI, type Lingua } from '../../../../shared/lingue/index'
import { baseNotebook, projectModel } from '../../../../shared/notebooks'
import { externalService } from '../../../../shared/modelLocation'
import type { PhotoWindow } from '../../../../shared/windowGuide'
import { photographWindow } from '../../windowPhotos'

/** After this long the small window opens empty again, guide or not. */
const GUIDE_MS = 30 * 60_000

/** Where the photo is: `ready` to leave with the question, or `sent` in the guide under way. */
type Shot = { window: PhotoWindow; photo: string; state: 'ready' | 'sent'; at: number }

/**
 * Where a photo sent from the small window goes.
 *
 * @param chatId - the chat it goes in, empty for a new one of the base project
 * @returns the name of the online service, or null when it stays here
 */
async function destination(chatId: string): Promise<string | null> {
  const { settings, conversations } = await window.lume.getState()
  const model =
    conversations.find((chat) => chat.id === chatId)?.model ||
    projectModel(settings, baseNotebook(settings.quaderni).id)
  // Only the server knows the remote models with an ordinary name.
  const status = await window.lume.ollamaStatus().catch(() => null)
  return externalService(settings, model, status?.remoti)
}

/**
 * Photographs a window for the question of the small window. The first offered is the one in front, which is the one
 * being looked at when the small window came up.
 *
 * @param language - the language of the window
 * @param chatId - the chat of the guide under way, empty for a new one: its model says where the photo goes
 * @returns the photo, what went wrong, where it would go, and what takes, changes or drops it
 */
export function useQuickGuide(language: Lingua, chatId: () => string) {
  const words = TESTI[language]
  const [shot, setShot] = useState<Shot | null>(null)
  const [problem, setProblem] = useState('')
  const [online, setOnline] = useState<string | null>(null)
  const [shooting, setShooting] = useState(false)
  // The place in the list of the window shown: «Another» goes on from there.
  const place = useRef(0)

  /** Photographs a window. @returns the photo, or null when it is gone */
  async function shoot(window: PhotoWindow, state: Shot['state']): Promise<string | null> {
    // ! Before the picture, and at every step: the model may have been changed meanwhile.
    setOnline(await destination(state === 'sent' ? chatId() : ''))
    const photo = await photographWindow(window, words.allegati).catch(() => null)
    if (photo) setShot({ window, photo, state, at: Date.now() })
    setProblem(photo ? '' : words.casella.windowPhoto.gone)
    return photo
  }

  /** Runs one picture at a time: a second click waits for nothing, it does nothing. */
  async function once<T>(take: () => Promise<T>): Promise<T | null> {
    if (shooting) return null
    setShooting(true)
    try {
      return await take()
    } finally {
      setShooting(false)
    }
  }

  /** Offers the window in front, or the one after the one shown. @param step - 0 for the first, 1 for another */
  async function pick(step: 0 | 1): Promise<void> {
    const list = await window.lume.windowPhoto?.list().catch(() => null)
    if (list?.status !== 'ok') return setProblem(words.casella.windowPhoto[list?.status ?? 'failed'])
    if (!list.windows.length) return setProblem(words.casella.windowPhoto.none)
    place.current = step ? (place.current + 1) % list.windows.length : 0
    const { id, name } = list.windows[place.current]
    await shoot({ id, name }, 'ready')
  }

  return {
    /** Missing on Linux, where no window can be photographed. */
    can: Boolean(window.lume.windowPhoto),
    shot,
    problem,
    online,
    shooting,
    pick: (step: 0 | 1) => once(() => pick(step)),
    /** Takes the same window again, for the next step. */
    again: () => once(() => (shot ? shoot(shot.window, 'sent') : Promise.resolve(null))),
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

// Which window each photo in the chats was taken of. Only in memory: after a restart the windows have other ids.
import { WINDOW_PHOTO_SIDE } from '../../shared/limits'
import type { Testi } from '../../shared/lingue/index'
import type { PhotoWindow } from '../../shared/windowGuide'
import { preparePhoto } from './photo'

/** How many photos are remembered: each is a long text. */
const REMEMBERED = 30

const windows = new Map<string, PhotoWindow>()

/** @param photo - a data URL @returns the window it was taken of, when it is known */
export const windowOf = (photo: string): PhotoWindow | undefined => windows.get(photo)

/** Remembers the window of a photo, and forgets the oldest ones. */
function remember(photo: string, window: PhotoWindow): void {
  windows.set(photo, window)
  for (const old of [...windows.keys()].slice(0, -REMEMBERED)) windows.delete(old)
}

/** A photo marked by hand is still of the same window. @param from - the photo as taken @param to - the marked one */
export function sameWindow(from: string, to: string): void {
  const window = windows.get(from)
  if (window) remember(to, window)
}

/** Ends the guides on a window: its photos are ordinary ones from now on. */
export function forgetWindow(id: string): void {
  for (const [photo, window] of windows) if (window.id === id) windows.delete(photo)
}

/**
 * Takes one picture of a window, ready for a message.
 *
 * @param window - the window, one of the last list
 * @param texts - the words for a picture that cannot be read
 * @returns the photo as a data URL, or null when the window is gone
 */
export async function photographWindow(window: PhotoWindow, texts: Testi['allegati']): Promise<string | null> {
  const picture = await globalThis.window.lume.windowPhoto?.take(window.id).catch(() => null)
  if (!picture) return null
  const file = new File([picture as BlobPart], 'finestra.jpg', { type: 'image/jpeg' })
  const photo = await preparePhoto(file, texts, WINDOW_PHOTO_SIDE)
  remember(photo, { id: window.id, name: window.name })
  return photo
}

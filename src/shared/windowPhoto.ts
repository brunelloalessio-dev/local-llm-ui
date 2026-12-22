/**
 * «Photograph a window»: one picture of one window, chosen by the person, that goes in the message like any photo.
 * The model looks at it and explains; it never asks for one and never clicks. Logic only, no Electron.
 */
import { WINDOWS_LISTED_MAX } from './limits'

/** A window to choose from: its id for the system, its title and a small picture. */
export type WindowChoice = { id: string; name: string; thumbnail: string }

/** What the computer answers when asked for the windows. `denied`: macOS does not let Fioca see them. */
export type WindowList = { status: 'ok'; windows: WindowChoice[] } | { status: 'denied' | 'failed' }

/** The number of a window inside its id, such as `42` in `window:42:0`; undefined for a whole screen. */
const windowNumber = (id: string) => /^window:(\d+):/.exec(id)?.[1]

/**
 * The windows worth showing: not Fioca's own, not the nameless ones the system keeps for itself, never a whole screen.
 *
 * @param sources - what the system lists
 * @param own - the ids of Fioca's windows
 * @returns the first `WINDOWS_LISTED_MAX` that can be photographed, in the system's order (front first)
 */
export function photographable<T extends { id: string; name: string; empty: boolean }>(
  sources: T[],
  own: string[]
): T[] {
  const mine = new Set(own.map(windowNumber))
  return sources
    .filter(({ id, name, empty }) => {
      const number = windowNumber(id)
      return number !== undefined && !mine.has(number) && name.trim() !== '' && !empty
    })
    .slice(0, WINDOWS_LISTED_MAX)
}

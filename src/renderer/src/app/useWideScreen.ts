import { useSyncExternalStore } from 'react'

/** Wide enough for the panel beside the chat; narrower, the same content opens in a sheet from the bottom. */
const WIDE = '(min-width: 900px)'

/**
 * Listens to the width of the window, so a panel can move into a sheet while it is open.
 *
 * @param onChange - called when the window crosses the width
 * @returns what stops listening
 */
function subscribe(onChange: () => void) {
  const query = window.matchMedia(WIDE)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

/**
 * Whether the window is wide enough for a panel beside the chat (900 px).
 *
 * @returns true from 900 px up, and it changes as the window is resized
 */
export function useWideScreen(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia(WIDE).matches)
}

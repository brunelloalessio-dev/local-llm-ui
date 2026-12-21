import { useCallback, useSyncExternalStore } from 'react'

/**
 * Whether the window is at least this wide, following it as it is resized: 900 px fits a panel beside the
 * chat, 640 px a sheet in the middle instead of one from the bottom.
 *
 * @param width - the smallest width, in pixels; 900 by default
 * @returns true from that width up
 */
export function useWideScreen(width = 900): boolean {
  const query = `(min-width: ${width}px)`
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    [query]
  )
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches)
}

/** @returns whether the window is wide enough now for a panel beside the chat, for a click that asks only then */
export const isWideScreen = (): boolean => window.matchMedia('(min-width: 900px)').matches

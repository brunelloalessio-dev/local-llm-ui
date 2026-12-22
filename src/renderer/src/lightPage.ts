// Whether the page is light right now, for what is drawn with its own colours and cannot follow the theme by itself.
import { useSyncExternalStore } from 'react'

/** Calls back when the class of the page changes: `appearance.ts` writes the theme there. */
function subscribe(changed: () => void): () => void {
  const watcher = new MutationObserver(changed)
  watcher.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  return () => watcher.disconnect()
}

/** @returns true on a light theme, again at every change */
export const useLightPage = (): boolean =>
  useSyncExternalStore(subscribe, () => document.documentElement.classList.contains('light'))

// What the swipe of the phone menu needs to know about the page.

/** Pixels per millisecond above which a lift of the finger counts as a flick. */
export const SWIPE_FLICK = 0.3

/**
 * Puts the shell at rest, open or closed: the styles animate from wherever the finger left it.
 *
 * @param shell the element holding drawer and chat
 * @param open whether the menu is open
 */
export function settle(shell: HTMLElement, open: boolean): void {
  shell.dataset.menu = open ? 'open' : 'closed'
  shell.style.setProperty('--menu-open', open ? '1' : '0')
}

/**
 * Whether the touch started on something that itself scrolls sideways, such as a wide table.
 *
 * @param target what was touched
 * @returns true when the swipe belongs to it
 */
export function sidewaysScroller(target: EventTarget | null): boolean {
  for (let node = target instanceof Element ? target : null; node; node = node.parentElement) {
    if (node.scrollWidth <= node.clientWidth + 1) continue
    const overflow = getComputedStyle(node).overflowX
    if (overflow === 'auto' || overflow === 'scroll') return true
  }
  return false
}

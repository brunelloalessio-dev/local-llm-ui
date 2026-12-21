// What the find bar needs, wherever it is: the chat and the document viewer each give their own.
import { createContext } from 'react'
import { useProvided } from '../chat/conversation'

/** A search with its matches. */
export type FindField = {
  /** Name of the field: what is being searched. */
  label: string
  text: string
  setText: (text: string) => void
  /** How many matches; null while they are being counted. */
  total: number | null
  /** The match shown, from 1; 0 when there is none. */
  position: number
  /** Moves by one, -1 back and 1 forward, wrapping around. */
  goTo: (direction: number) => void
  close: () => void
}

export const FindFieldContext = createContext<FindField | null>(null)

/** @returns the search around this component */
export const useFindField = () => useProvided(FindFieldContext)

/**
 * Whether a key opens the find field: ⌘F on the Mac, Ctrl+F elsewhere. On the Mac Ctrl+F stays with the cursor.
 *
 * @param event - the key pressed
 * @returns true for the shortcut
 */
export function isFindShortcut(event: KeyboardEvent): boolean {
  const command = /Mac|iPhone|iPad/.test(navigator.platform) ? event.metaKey : event.ctrlKey
  return command && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'f'
}

/**
 * Puts the cursor in the find field that is on screen, with its text selected.
 *
 * @param inside - where to look: the page, or the window that is open over it
 */
export function focusFindField(inside: ParentNode = document): void {
  requestAnimationFrame(() => {
    // A chat has two bars, for computer and phone: take the visible one.
    const field = [...inside.querySelectorAll<HTMLInputElement>('[data-trova]')].find((el) => el.offsetParent)
    field?.focus()
    field?.select()
  })
}

// Search inside the Settings sheet. Every tab stays in the page (see `TabPanel`), so the search
// reads the text that is already there: a new setting is found with no list to keep up to date,
// in every language.
import { createContext, useContext } from 'react'

/** The words typed in the search field; empty when not searching. */
export const SettingsQueryContext = createContext('')

/** @returns the words typed in the search field */
export const useSettingsQuery = () => useContext(SettingsQueryContext)

/**
 * Lowercases and drops accents, so «cifratura» finds «Cifratura» and «e» finds «è».
 *
 * @param text any text
 * @returns the text ready to compare
 */
export function plain(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

/**
 * Whether a block of settings answers a search: every word typed must appear in it.
 *
 * @param text what the block shows
 * @param query what was typed
 * @returns true if every word of the query is in the text
 * @example blockMatches('Cifra le chat con una frase', 'chat frase') // true
 */
export function blockMatches(text: string, query: string): boolean {
  const words = plain(query).split(/\s+/).filter(Boolean)
  const haystack = plain(text)
  return words.every((word) => haystack.includes(word))
}

/**
 * Hides, in the tabs under `root`, every block that does not answer the query, and every tab left
 * empty. With an empty query everything is shown again. It works on the page itself because the
 * blocks are made of many small components.
 *
 * ! A tab's children that are not blocks (notes, errors) are hidden while searching, unless they
 * ! carry `data-keep`.
 *
 * @param root the scrolling part of the sheet
 * @param query what was typed
 * @returns how many blocks are shown
 */
export function applySearch(root: HTMLElement, query: string): number {
  const searching = query.trim() !== ''
  let shown = 0
  for (const panel of root.querySelectorAll<HTMLElement>('[data-scheda]')) {
    let any = false
    for (const child of Array.from(panel.children) as HTMLElement[]) {
      const isBlock = child.hasAttribute('data-block')
      const visible =
        !searching || (isBlock ? blockMatches(child.textContent ?? '', query) : child.hasAttribute('data-keep'))
      if (child.hidden === visible) child.hidden = !visible
      if (isBlock && visible) any = true
    }
    if (any && searching) shown += panel.querySelectorAll(':scope > [data-block]:not([hidden])').length
    else if (!searching) shown += 1
    const panelVisible = !searching || any
    if (panel.hidden === panelVisible) panel.hidden = !panelVisible
  }
  return shown
}

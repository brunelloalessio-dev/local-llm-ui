import { useState } from 'react'
import { filterPrompts, slashQuery, type SavedPrompt } from '../../../../shared/prompts'
import { usePrompts } from '../prompts/promptsState'

/** What the «/» menu shows and which line is chosen. */
export type SlashMenu = {
  /** True while the message is just a slash and some words, and it was not closed with Escape. */
  open: boolean
  /** Prompts that match, best first. */
  items: SavedPrompt[]
  /** Chosen line, always inside `items`. */
  index: number
  setIndex: (index: number) => void
  /** Closes it until the text changes. */
  close: () => void
}

/**
 * The library of prompts as a menu over the message box: it opens when the message starts with «/»
 * and filters on the words that follow.
 *
 * @param draft the message being written
 * @returns the menu state
 */
export function useSlashMenu(draft: string): SlashMenu {
  const { prompts } = usePrompts()
  const [closedFor, setClosedFor] = useState<string | null>(null)
  const [chosen, setIndex] = useState(0)
  const query = slashQuery(draft)
  const open = query !== null && closedFor !== draft
  const items = open ? filterPrompts(prompts, query) : []
  return {
    open,
    items,
    index: Math.min(chosen, Math.max(items.length - 1, 0)),
    setIndex,
    close: () => setClosedFor(draft)
  }
}

import { useState } from 'react'
import { asksForExamples, filterPrompts, slashQuery, type SavedPrompt } from '../../../../shared/prompts'
import { useLanguage } from '../../language'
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
  /** True when the lines are examples of requests (the message is «/esempi»), not the library. */
  examples: boolean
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
  const examplesList = useLanguage().testi.prompts.examples
  const [closedFor, setClosedFor] = useState<string | null>(null)
  const [chosen, setIndex] = useState(0)
  const query = slashQuery(draft)
  const open = query !== null && closedFor !== draft
  const examples = open && asksForExamples(query)
  // An instruction saved with that very word comes first: the examples would hide it.
  const namesakes = examples ? prompts.filter((item) => item.nome.toLowerCase() === query?.trim().toLowerCase()) : []
  const items: SavedPrompt[] = examples
    ? [...namesakes, ...examplesList.map((item) => ({ id: item.id, nome: item.nome, testo: item.testo }))]
    : open
      ? filterPrompts(prompts, query)
      : []
  return {
    open,
    examples,
    items,
    index: Math.min(chosen, Math.max(items.length - 1, 0)),
    setIndex,
    close: () => setClosedFor(draft)
  }
}

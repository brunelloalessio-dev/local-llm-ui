import { attachmentsOf, photosOf } from './attachments'
import type { Conversation, Notebook } from './types'

/** The first things to try, shown to who has just installed. */
export type FirstTryId = 'domanda' | 'web' | 'foto' | 'documento' | 'quaderno' | 'telefono'

/** One entry of that list, as the screen shows it in its language. */
export type FirstTry = {
  id: FirstTryId
  titolo: string
  /** The request that ends up in the message box. */
  richiesta?: string
  /** Switches web search on. */
  web?: boolean
  /** What to do by hand. */
  aiuto?: string
}

/** The list, in the order shown. ! The ids tie each entry to `completedTries` and to its texts. */
export const FIRST_TRIES: { id: FirstTryId; web?: boolean }[] = [
  { id: 'domanda' },
  { id: 'web', web: true },
  { id: 'foto' },
  { id: 'documento' },
  { id: 'quaderno' },
  { id: 'telefono' }
]

/**
 * Which tries turn out to be done already, looking at chats and projects.
 * The phone one cannot be told from here.
 *
 * @param conversations All the chats.
 * @param notebooks All the projects.
 */
export function completedTries(conversations: Conversation[], notebooks: Notebook[]): FirstTryId[] {
  const done = new Set<FirstTryId>()
  for (const chat of conversations) {
    chat.messages.forEach((message, index) => {
      // Only what got an answer counts.
      if (message.role !== 'assistant' || !message.content) return
      const question = chat.messages[index - 1]
      done.add('domanda')
      if (message.traces?.some((trace) => trace.name === 'web_search')) done.add('web')
      if (photosOf(question).length) done.add('foto')
      if (attachmentsOf(question).length) done.add('documento')
    })
  }
  if (notebooks.some((notebook) => notebook.nota?.trim())) done.add('quaderno')
  return [...done]
}

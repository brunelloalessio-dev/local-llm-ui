/**
 * The guide on a window: after «where do I click to…» an answer offers to photograph the same window again and ask
 * for the next step. One picture for each click, never by itself. Logic only.
 */

/** The window a photo was taken of: its id for the system, which lasts while it is open, and its title. */
export type PhotoWindow = { id: string; name: string }

/** The little of a message this needs. */
type Said = { id: string; role: string; content: string; images?: string[]; image?: string }

/** Words of a question on what to do in a window, in Italian and English. */
const WHERE =
  /\b(?:dove|come (?:si|faccio|posso|devo)|clicc\w*|prem\w*|tocc\w*|(?:che|quale) (?:tasto|pulsante|voce|menu)|passo|where|how (?:do|can|to)|click|press|tap|which (?:button|menu)|step)\b/i

/** How many questions without a photo may follow before the guide is over. */
const ASIDES = 2

/**
 * Whether a question asks what to do in a window, and not what is written there.
 *
 * @param question - the words sent with the photo
 * @returns true when a next step makes sense
 */
export const asksWhere = (question: string): boolean => WHERE.test(question)

/**
 * The guide an answer belongs to.
 *
 * @param messages - the messages of the chat
 * @param answerId - the answer
 * @param windowOf - the window a photo was taken of, when it is known
 * @returns the window and the number of steps so far, or null when there is no next step to offer
 */
export function guideAt(
  messages: Said[],
  answerId: string,
  windowOf: (photo: string) => PhotoWindow | undefined
): { window: PhotoWindow; step: number } | null {
  // Only under the last answer: before it there is nothing to go on from.
  if (messages.at(-1)?.id !== answerId) return null
  const asked = messages.filter((message) => message.role === 'user')
  const windows = asked.map((message) => {
    const photos = message.images?.length ? message.images : message.image ? [message.image] : []
    return photos.map(windowOf).find(Boolean)
  })
  const last = windows.reduce((found, window, index) => (window ? index : found), -1)
  const window = windows[last]
  if (!window || asked.length - 1 - last > ASIDES) return null
  let first = last
  while (first > 0 && windows[first - 1]?.id === window.id) first -= 1
  return asksWhere(asked[first].content) ? { window, step: last - first + 1 } : null
}

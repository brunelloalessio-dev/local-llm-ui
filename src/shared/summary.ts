import type { OllamaMessage } from './types'

/** Opening of the summary turn. ! Saved chats are recognised by it. */
const SUMMARY_START = 'Riassunto della chat fin qui.'
/** The model's reply that closes the summary. */
const SUMMARY_ACK = 'Continuo da questo riassunto.'

/**
 * The two turns that take the place of the chat after compacting.
 *
 * ! The line on `cerca_ricordi` is here and not in the tool's description: it weighs only on the chats that need it.
 *
 * @param summary The summary written by the model.
 * @param searchable Whether the model of the chat can look the older messages up again (one that stays here).
 */
export function turnsFromSummary(summary: string, searchable = false): OllamaMessage[] {
  const again = searchable ? ' Se manca un dettaglio detto prima, cercalo con cerca_ricordi invece di indovinare.' : ''
  return [
    {
      role: 'user',
      content: `${SUMMARY_START} Usalo come contesto, senza ripeterlo se non serve.${again}\n\n${summary}`
    },
    { role: 'assistant', content: SUMMARY_ACK }
  ]
}

/**
 * The turn left by compacting. It is not a message from the writer, so redo and edit
 * do not remove it.
 *
 * @param message A turn of the transcript.
 * @param index Its position: the summary can only be the first.
 */
export function isSummary(message: OllamaMessage, index: number): boolean {
  return index === 0 && message.role === 'user' && message.content.startsWith(SUMMARY_START)
}

/**
 * What the model has in mind, written for whoever has to summarise it. It starts from
 * the transcript and not from the messages on screen: that also holds the notes of
 * documents read in parts and the previous summary.
 *
 * @param transcript What goes to the model.
 * @returns The text to summarise.
 */
export function textToSummarize(transcript: OllamaMessage[]): string {
  const blocks: string[] = []
  for (const [index, message] of transcript.entries()) {
    if (message.hidden || message.role === 'tool') continue
    const text = (message.content || '').trim()
    if (!text || text === SUMMARY_ACK) continue
    if (isSummary(message, index)) blocks.push(text)
    else blocks.push(`${message.role === 'user' ? 'Utente' : 'Assistente'}:\n${text}`)
  }
  return blocks.join('\n\n')
}

/**
 * Whether «Dirama» is impossible from an answer: once a chat was compacted, the summary may already
 * contain the turns after it, so a branch can only start from the last answer.
 *
 * @param transcript What goes to the model.
 * @param messages The messages on screen.
 * @param messageId The answer the branch would start from.
 * @returns True if the branch cannot be made from it.
 */
export function branchBlocked(
  transcript: OllamaMessage[],
  messages: { id: string; role: string }[],
  messageId: string
): boolean {
  if (!transcript.some(isSummary)) return false
  return [...messages].reverse().find((message) => message.role === 'assistant')?.id !== messageId
}

/** The latest exchanges a progressive summary leaves whole: the person's last requests and what followed. */
const KEPT_EXCHANGES = 2

/**
 * Where the recent part of a chat starts, for a progressive summary: the old part before it is
 * summarised, the recent part stays word for word. It always starts on a message of the person, so
 * a tool call is never cut from its answer.
 *
 * @param transcript What goes to the model.
 * @param keep How many of the person's latest messages stay whole, with what followed them.
 * @returns The index of the first turn kept, or null when the old part would hold nothing new.
 * @example recentPartStart(turns, 2) // 6: turns 0–5 are summarised
 */
export function recentPartStart(transcript: OllamaMessage[], keep = KEPT_EXCHANGES): number | null {
  let seen = 0
  for (let index = transcript.length - 1; index >= 0; index--) {
    const turn = transcript[index]
    if (turn.role !== 'user' || turn.hidden || isSummary(turn, index)) continue
    seen += 1
    if (seen < keep) continue
    // The earlier summary and its reply count as old already: something more must be there to summarise.
    const already = isSummary(transcript[0] ?? { role: 'user', content: '' }, 0) ? 2 : 0
    return index > already ? index : null
  }
  return null
}

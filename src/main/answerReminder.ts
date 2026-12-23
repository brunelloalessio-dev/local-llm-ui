// The click on «Add» under «Ricordamelo»: a reminder of something an answer said.
// ! Nothing is written without that click, and what is written is what was on screen: the person may have corrected it.
import { receivedReminder } from '../shared/answerReminder'
import { reminderDay, type RemindOutcome } from '../shared/deadlines'
import { dayReminder } from './deadlinesWindow'
import { writeEvent } from './eventDecision'
import { computerTexts } from './language'
import { calendarWriteOn } from './reply/calendarCall'
import { getConversation, getSettings } from './store'

/** Reminders being written, by answer: a second click waits for the first. */
const writing = new Set<string>()

/**
 * Writes the reminder of an answer.
 *
 * @param conversationId - the chat
 * @param messageId - the answer
 * @param value - the words, the day and how many days before; not trusted
 * @param locked - why this device may not write reminders, or empty when it may
 * @returns whether it was added, and why not
 */
export async function remindAnswer(
  conversationId: string,
  messageId: string,
  value: unknown,
  locked: string
): Promise<RemindOutcome> {
  const words = computerTexts().week.deadlines
  const chat = getConversation(conversationId)
  if (!chat?.messages.some((item) => item.id === messageId)) return { ok: false, errore: words.gone }
  const asked = receivedReminder(value)
  const day = asked && reminderDay(asked.day, asked.before, new Date())
  if (!asked || !day) return { ok: false, errore: words.gone }
  if (locked) return { ok: false, errore: locked }
  if (!calendarWriteOn(getSettings())) return { ok: false, errore: words.writeOff }
  if (writing.has(messageId)) return { ok: false, errore: computerTexts().reminders.answer.writing }
  writing.add(messageId)
  try {
    const proposal = dayReminder(asked.title, day, chat.title)
    const problem = await writeEvent(proposal)
    return problem ? { ok: false, errore: problem } : { ok: true, ...(proposal.opensFile && { file: true }) }
  } finally {
    writing.delete(messageId)
  }
}

// The clicks on the card of a meeting: its ticked tasks go in the list, or in the Reminders some days before their day.
// ! The tasks come from the message, never from the page, which only says which ones.
import { reminderDay } from '../shared/deadlines'
import { receivedMinutes, taskLine, type Minutes, type MinutesTask } from '../shared/minutes'
import { dayReminder } from './deadlinesWindow'
import { writeEvent } from './eventDecision'
import { computerTexts } from './language'
import { calendarWriteOn } from './reply/calendarCall'
import { getConversation, getSettings, saveConversation } from './store'
import { addListItems } from './tickLists'

/** What came of a click. */
type Outcome = { ok: boolean; errore?: string }

/** Cards being written, by message: a second click waits for the first. */
const writing = new Set<string>()

/** Marks some tasks of a card, read again: the chat may have changed meanwhile. */
function mark(conversationId: string, messageId: string, at: number[], part: Partial<MinutesTask>): void {
  const conversation = getConversation(conversationId)
  const message = conversation?.messages.find((item) => item.id === messageId)
  if (!conversation || !message?.minutes) return
  const tasks = message.minutes.tasks.map((task, index) => (at.includes(index) ? { ...task, ...part } : task))
  message.minutes = { ...message.minutes, tasks }
  saveConversation(conversation)
}

/** Writes the reminders one by one. ! Each is marked at once, so that «Add» again never writes it twice. */
async function remind(ids: [string, string], card: Minutes, tasks: number[], before: number): Promise<Outcome> {
  const words = computerTexts().week.deadlines
  const now = new Date()
  const due = tasks.flatMap((at) => {
    const task = card.tasks[at]
    const day = task.reminded || !task.day ? null : reminderDay(task.day, before, now)
    return day ? [{ at, day, title: taskLine(task) }] : []
  })
  if (!due.length) return { ok: false, errore: words.gone }
  if (!calendarWriteOn(getSettings())) return { ok: false, errore: words.writeOff }
  for (const { at, day, title } of due) {
    const proposal = dayReminder(title, day, card.document)
    const problem = await writeEvent(proposal)
    if (problem) return { ok: false, errore: problem }
    mark(...ids, [at], { reminded: day, ...(proposal.opensFile && { remindedFile: true }) })
  }
  return { ok: true }
}

/**
 * Answers the card of a meeting.
 *
 * @param conversationId - the chat
 * @param messageId - the answer with the card
 * @param value - the ticked tasks, with `list` or with how many days `before`; not trusted
 * @param locked - why this device may not write reminders, or empty when it may
 * @returns whether it was done, and why not
 */
export async function decideMinutes(
  conversationId: string,
  messageId: string,
  value: unknown,
  locked: string
): Promise<Outcome> {
  const card = getConversation(conversationId)?.messages.find((item) => item.id === messageId)?.minutes
  const asked = card && receivedMinutes(value, card)
  if (!card || !asked) return { ok: false }
  const { tasks, before } = asked
  const { minutes: words, lists } = computerTexts()
  if (before === null) {
    const left = tasks.filter((at) => !card.tasks[at].listed)
    if (
      left.length &&
      !addListItems(
        words.listName,
        left.map((at) => taskLine(card.tasks[at])),
        []
      )
    )
      return { ok: false, errore: lists.full }
    mark(conversationId, messageId, left, { listed: true })
    return { ok: true }
  }
  if (locked) return { ok: false, errore: locked }
  if (writing.has(messageId)) return { ok: true }
  writing.add(messageId)
  try {
    return await remind([conversationId, messageId], card, tasks, before)
  } finally {
    writing.delete(messageId)
  }
}

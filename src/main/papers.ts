// The clicks on the card of a photographed paper: it becomes a document of a project, or a reminder for its day.
// ! Like a sheet photographed from the phone it only adds, and the words of the document come from the message, never
// ! from the page. The day and the sum are those the person has on the card: that click is the confirmation.
import { randomUUID } from 'crypto'
import { PROJECT_DOCUMENTS_MAX, REMINDER_BEFORE_MAX } from '../shared/limits'
import type { DocumentFacts } from '../shared/documentFacts'
import { paperText, receivedNumbers, type PaperCard } from '../shared/paper'
import { newDocumentName } from '../shared/projectDocuments'
import { isObject } from '../shared/validate'
import { deadlineReminder } from './deadlinesWindow'
import { writeEvent } from './eventDecision'
import { computerTexts } from './language'
import { projectDocuments, saveProjectDocuments } from './projectDocuments'
import { knownProject } from './projectPhotos'
import { calendarWriteOn } from './reply/calendarCall'
import { isLocked } from './storage/dataKey'
import { getConversation, getSettings, saveConversation } from './store'

/** What came of a click. */
type Outcome = { ok: boolean; errore?: string }

/** Reminders being written, by message: a second click waits for the first. */
const writing = new Set<string>()

/**
 * Changes the card of a message, if it is still there.
 *
 * @param conversationId - the chat
 * @param messageId - the answer with the card
 * @param part - what changes, with the doubts that are left
 */
function change(conversationId: string, messageId: string, part: Partial<PaperCard>): void {
  const conversation = getConversation(conversationId)
  const message = conversation?.messages.find((item) => item.id === messageId)
  if (!conversation || !message?.paper) return
  const { doubts: _before, ...card } = message.paper
  message.paper = { ...card, ...part }
  saveConversation(conversation)
}

/** What the dossier says of it: the numbers the person has just confirmed, with no model. */
const factsOf = ({ kind, name, day, cents }: PaperCard): DocumentFacts => ({
  kind,
  days: day ? [{ what: name || computerTexts().paper.title, day, page: null }] : [],
  // A letter may name a sum that is owed to the person, or that nobody has paid: only a bill is spending.
  sums: kind === 'bill' && cents ? [{ what: name, cents, day, page: null }] : [],
  people: []
})

/** Puts the paper in a project. @returns the name of the document, or why not */
function keep(card: PaperCard, projectIdValue: unknown): Outcome & { projectId?: string; document?: string } {
  const { paper: words, projectDocuments: texts } = computerTexts()
  const projectId = knownProject(projectIdValue)
  if (!projectId) return { ok: false, errore: words.check }
  if (isLocked()) return { ok: false, errore: texts.locked }
  const documents = projectDocuments(projectId)
  if (documents.length >= PROJECT_DOCUMENTS_MAX) return { ok: false, errore: texts.full(PROJECT_DOCUMENTS_MAX) }
  const document = newDocumentName(
    [card.name || words.title, card.from].filter(Boolean).join(' '),
    documents.map((doc) => doc.name)
  )
  saveProjectDocuments(projectId, [
    ...documents,
    { id: randomUUID(), name: document, text: paperText(card), addedAt: Date.now(), facts: factsOf(card) }
  ])
  return { ok: true, projectId, document }
}

/** Writes the reminder of a paper. @returns the day it is for, or why not */
async function remind(
  card: PaperCard,
  before: unknown
): Promise<Outcome & Pick<PaperCard, 'reminded' | 'remindedFile'>> {
  const words = computerTexts().week.deadlines
  const days =
    Number.isInteger(before) && (before as number) >= 0 && (before as number) <= REMINDER_BEFORE_MAX
      ? (before as number)
      : 0
  const what = [card.name, card.from].filter(Boolean).join(' · ')
  const deadline = {
    day: card.day,
    kind: card.kind === 'bill' ? ('payment' as const) : ('expiry' as const),
    what,
    document: card.document ?? what,
    page: null
  }
  const proposal = card.day ? deadlineReminder(deadline, days, new Date()) : null
  if (!proposal) return { ok: false, errore: words.gone }
  if (!calendarWriteOn(getSettings())) return { ok: false, errore: words.writeOff }
  const problem = await writeEvent(proposal)
  return problem
    ? { ok: false, errore: problem }
    : { ok: true, reminded: proposal.start, ...(proposal.opensFile && { remindedFile: true }) }
}

/**
 * Answers the card of a paper.
 *
 * @param conversationId - the chat
 * @param messageId - the answer with the card
 * @param value - the day and the sum on the card, with `projectId` to keep it or `before` for a reminder; not trusted
 * @param locked - why this device may not write reminders, or empty when it may
 * @returns whether it was done, and why not
 */
export async function decidePaper(
  conversationId: string,
  messageId: string,
  value: unknown,
  locked: string
): Promise<Outcome> {
  const card = getConversation(conversationId)?.messages.find((item) => item.id === messageId)?.paper
  const numbers = receivedNumbers(value)
  if (!card) return { ok: false }
  if (!numbers || !isObject(value)) return { ok: false, errore: computerTexts().paper.check }
  const corrected = { ...card, ...numbers }
  if (value.projectId !== undefined) {
    if (card.document) return { ok: true }
    const { ok, errore, projectId, document } = keep(corrected, value.projectId)
    if (ok) change(conversationId, messageId, { ...numbers, projectId, document })
    return { ok, errore }
  }
  if (locked) return { ok: false, errore: locked }
  if (card.reminded || writing.has(messageId)) return { ok: true }
  writing.add(messageId)
  try {
    const { ok, errore, ...done } = await remind(corrected, value.before)
    // ! A reminder confirms only its day: a sum still in doubt stays in doubt.
    const left = card.doubts?.cents && { cents: card.doubts.cents }
    if (ok) change(conversationId, messageId, { day: numbers.day, ...done, ...(left && { doubts: left }) })
    return { ok, errore }
  } finally {
    writing.delete(messageId)
  }
}

// The click on «Do these»: the ticked actions of the card, one after the other.
// ! What to do comes from the message, never from the page, which says which ones and corrects their words and day.
import { bundlePicksFrom, corrected, openActions, type BundleAction, type BundlePick } from '../shared/bundle'
import { writeEvent } from './eventDecision'
import { computerTexts } from './language'
import { calendarWriteOn } from './reply/calendarCall'
import { getConversation, getSettings, saveConversation } from './store'
import { addListItems } from './tickLists'

/** Cards being worked on, by message: a second click waits for the first. */
const working = new Set<string>()

/** The card, read again: the chat may have changed while the Calendar answered. */
const cardOf = (conversationId: string, messageId: string) =>
  getConversation(conversationId)?.messages.find((item) => item.id === messageId)?.bundle

/** Writes what became of some actions. ! At once, one by one: what is done is never done twice, even after a crash. */
function mark(ids: [string, string], change: (action: BundleAction, index: number) => BundleAction): void {
  const conversation = getConversation(ids[0])
  const message = conversation?.messages.find((item) => item.id === ids[1])
  if (!conversation || !message?.bundle) return
  message.bundle = { ...message.bundle, actions: message.bundle.actions.map(change) }
  saveConversation(conversation)
}

/**
 * Does one action.
 *
 * @param action - the action, already corrected
 * @param locked - why this device may not write in the Calendar, or empty when it may
 * @returns why it was not done, or empty
 */
async function perform(action: BundleAction, locked: string): Promise<string> {
  const { calendar, lists } = computerTexts()
  // The words are copied by the screen that was clicked: here it is only written down.
  if (action.kind === 'message') return ''
  if (action.kind === 'list') return addListItems(action.list, action.items) ? '' : lists.full
  if (locked) return locked
  if (!calendarWriteOn(getSettings())) return calendar.event.off
  return writeEvent(action.proposal)
}

/** Does the ticked actions in order. One that fails does not stop the others. */
async function performAll(ids: [string, string], picks: BundlePick[], locked: string): Promise<void> {
  for (const pick of picks) {
    const action = cardOf(...ids)?.actions[pick.index]
    if (!action || (action.state !== 'proposed' && action.state !== 'failed')) continue
    const ready = corrected(action, pick)
    const problem = ready
      ? await perform(ready, locked).catch(() => computerTexts().bundle.failed)
      : computerTexts().bundle.wrong
    const { problem: _before, ...left } = ready ?? action
    mark(ids, (old, index) =>
      index === pick.index ? { ...left, state: problem ? 'failed' : 'done', ...(problem && { problem }) } : old
    )
  }
}

/**
 * Answers the card of «Do it all».
 *
 * @param conversationId - the chat
 * @param messageId - the answer with the card
 * @param value - the ticked actions with their corrections; an empty list drops the card. Not trusted
 * @param locked - why this device may not write in the Calendar, or empty when it may
 * @returns whether everything ticked was done; each row says its own reason
 */
export async function decideBundle(
  conversationId: string,
  messageId: string,
  value: unknown,
  locked: string
): Promise<{ ok: boolean }> {
  const ids: [string, string] = [conversationId, messageId]
  const card = cardOf(...ids)
  if (!card || !Array.isArray(value)) return { ok: false }
  const picks = bundlePicksFrom(value, card)
  // ! A wrong request does nothing and drops nothing.
  if (value.length && !picks.length) return { ok: true }
  if (working.has(messageId)) return { ok: true }
  working.add(messageId)
  try {
    const ticked = new Set(picks.map((pick) => pick.index))
    // What was not ticked was not wanted. One that failed stays, to be tried again.
    mark(ids, (action, index) =>
      !ticked.has(index) && (action.state === 'proposed' || !picks.length) && action.state !== 'done'
        ? { ...action, state: 'dropped' }
        : action
    )
    await performAll(ids, picks, locked)
  } finally {
    working.delete(messageId)
  }
  const after = cardOf(...ids)
  return { ok: !after || !openActions(after).length }
}

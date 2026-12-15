import type { Alert, Repeat } from '../shared/calendarEvent'
import { pickedCalendar } from '../shared/calendarChoice'
import { computerTexts } from './language'
import { createCalendarEvent } from './calendar'
import { calendarWriteOn } from './reply/calendarCall'
import { getConversation, getSettings, saveConversation } from './store'

/** Events being written right now, by message: a second click on the same card waits for the first. */
const writing = new Set<string>()

/**
 * Applies the answer to the card of a proposed event: adds it to the Calendar, or drops it.
 *
 * ! This is the only place that writes to the Calendar, and only on a click on the card. The
 * model's call never gets here: it only draws the card.
 *
 * @param conversationId - the chat
 * @param messageId - the answer carrying the card
 * @param choice - `aggiungi` writes the event, `no` drops the card
 * @param locked - true when this device may not change things (a phone without the code)
 * @param lockedMessage - what to tell, if so
 * @param picked - what was chosen on the card: a repetition or an alert (`null` for none, undefined
 *   to keep the proposed one) and the id of a calendar, which counts only if the card offered it
 * @returns whether it went well, and why not
 */
export async function decideEvent(
  conversationId: string,
  messageId: string,
  choice: 'aggiungi' | 'no',
  locked: boolean,
  lockedMessage: string,
  picked: { repeat?: Repeat | null; alert?: Alert | null; calendarId?: unknown } = {}
): Promise<{ ok: boolean; errore?: string }> {
  const { repeat, alert } = picked
  const words = computerTexts().calendar.event
  const conversation = getConversation(conversationId)
  const message = conversation?.messages.find((item) => item.id === messageId)
  const card = message?.calendarEvent
  if (!conversation || !message || !card) return { ok: false, errore: words.gone }
  // Answered already, maybe from another screen: nothing to write twice.
  if (card.state !== 'proposed') return { ok: true }
  const chosen = repeat === undefined ? card.proposal : { ...card.proposal, repeat: repeat ?? undefined }
  const warned = alert === undefined || chosen.reminder ? chosen : { ...chosen, alert: alert ?? undefined }
  const calendar = pickedCalendar(picked.calendarId, card.calendars)
  const proposal = calendar ? { ...warned, calendarId: calendar.id, calendarTitle: calendar.title } : warned
  if (choice === 'aggiungi') {
    if (locked) return { ok: false, errore: lockedMessage }
    if (!calendarWriteOn(getSettings())) return { ok: false, errore: words.off }
    if (writing.has(messageId)) return { ok: true }
    writing.add(messageId)
    try {
      const result = await createCalendarEvent(proposal, new AbortController().signal)
      const reminder = card.proposal.reminder === true
      const asked = computerTexts().calendar
      if (result === 'no-helper')
        return { ok: false, errore: reminder ? asked.event.reminder.noHelper : words.noHelper }
      if ('error' in result) {
        if (!reminder && process.platform !== 'darwin') return { ok: false, errore: words.fileFailed }
        const key = eventError(result.error)
        return { ok: false, errore: reminder ? asked.event.reminder[key] : asked.errors[key] }
      }
    } finally {
      writing.delete(messageId)
    }
  }
  // The chat may have changed while the Calendar answered: read it again before saving.
  const fresh = getConversation(conversationId)
  const target = fresh?.messages.find((item) => item.id === messageId)
  if (!fresh || !target?.calendarEvent) return { ok: true }
  target.calendarEvent = { ...target.calendarEvent, proposal, state: choice === 'aggiungi' ? 'added' : 'dropped' }
  saveConversation(fresh)
  return { ok: true }
}

/**
 * Which of the Calendar's sentences fits a helper error.
 *
 * @param error - the helper's reason
 * @returns the key in the Calendar's `errors`
 */
function eventError(error: string): 'denied' | 'restricted' | 'timeout' | 'failed' {
  return error === 'denied' || error === 'restricted' || error === 'timeout' ? error : 'failed'
}

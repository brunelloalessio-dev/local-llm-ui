import { remindAnswer } from '../answerReminder'
import { decideBundle } from '../bundleDecision'
import { decideMinutes } from '../minutesDecision'
import { decidePaper } from '../papers'
import { decideWarranty } from '../warranties'
import type { OperationName } from '../../shared/operations'
import { boundedText } from '../../shared/validate'
import { computerTexts } from '../language'
import { repeatOf, alertOf, cardKindOf } from '../../shared/calendarEvent'
import { decideEvent } from '../eventDecision'
import { decidePlan } from '../planDecision'
import { decideRevision } from '../revisionDecision'
import { letterPdf } from '../letterPdf'
import { answerCard, dayDeck, markStudy, setExamDay } from '../studyDecision'
import { decideList } from '../tickLists'
import { cancelTimer, startTimer } from '../timers'
import { automationsLocked, onlyWithCode, snapshot, type Handler } from './common'

/**
 * Answering the cards of what was photographed (a receipt with its warranty, a letter, a bill), of a meeting, and «Ricordamelo».
 *
 * @returns those handlers
 */
const paperCards = (): Partial<Record<OperationName, Handler>> => ({
  decidiGaranzia: (body, caller) => {
    const done = decideWarranty(
      boundedText(body.conversationId, 80),
      boundedText(body.messageId, 80),
      body.purchase ?? null
    )
    return { ...done, state: snapshot(caller) }
  },

  decidiCarta: async (body, caller) => {
    const done = await decidePaper(
      boundedText(body.conversationId, 80),
      boundedText(body.messageId, 80),
      body.decision,
      automationsLocked(caller) ? onlyWithCode() : ''
    )
    return { ...done, state: snapshot(caller) }
  },

  decidiVerbale: async (body, caller) => {
    const done = await decideMinutes(
      boundedText(body.conversationId, 80),
      boundedText(body.messageId, 80),
      body.decision,
      automationsLocked(caller) ? onlyWithCode() : ''
    )
    return { ...done, state: snapshot(caller) }
  },

  decidiTutto: async (body, caller) => {
    const done = await decideBundle(
      boundedText(body.conversationId, 80),
      boundedText(body.messageId, 80),
      body.decision,
      automationsLocked(caller) ? onlyWithCode() : ''
    )
    return { ...done, state: snapshot(caller) }
  },

  // Nothing of the chat changes: it only answers whether the reminder was added.
  ricordaRisposta: (body, caller) =>
    remindAnswer(
      boundedText(body.conversationId, 80),
      boundedText(body.messageId, 80),
      body.reminder,
      automationsLocked(caller) ? onlyWithCode() : ''
    )
})

/**
 * Answering the cards under an answer: a plan, a timer, a Calendar event, a list and a revised text.
 *
 * @returns those handlers
 */
export function cardOps(): Partial<Record<OperationName, Handler>> {
  return {
    ...paperCards(),

    // ! The signature is kept only for the window: from another device a letter is never signed.
    pdfLettera: (body, caller) => letterPdf(body.letter, caller.remoto ? undefined : body.signature),

    decidiPiano: (body, caller) => {
      const ok = decidePlan(
        boundedText(body.conversationId, 80),
        boundedText(body.messageId, 80),
        body.scelta === 'vai' ? 'vai' : 'no'
      )
      return { ok, state: snapshot(caller) }
    },

    annullaTimer: (body, caller) => {
      const ok = cancelTimer(boundedText(body.conversationId, 80), boundedText(body.messageId, 80))
      return { ok, state: snapshot(caller) }
    },

    avviaTimer: (body, caller) => {
      const done = startTimer(boundedText(body.conversationId, 80), body.minutes, body.text)
      const errore = done === 'ok' ? undefined : computerTexts().computer.timerProblems[done]
      return { ok: done === 'ok', errore, state: snapshot(caller) }
    },

    decidiEvento: async (body, caller) => {
      const result = await decideEvent(
        boundedText(body.conversationId, 80),
        boundedText(body.messageId, 80),
        body.scelta === 'aggiungi' ? 'aggiungi' : 'no',
        automationsLocked(caller),
        onlyWithCode(),
        {
          repeat: body.repeat === undefined ? undefined : (repeatOf(body.repeat) ?? null),
          // A page older than the alert sends none: the proposed one stays.
          alert: body.alert === undefined ? undefined : (alertOf(body.alert) ?? null),
          // Checked against the calendars on the card: a phone cannot name another one.
          calendarId: body.calendarId,
          // Checked against the events on the card, by place.
          events: body.events,
          // Taken only on a card that offers both.
          kind: cardKindOf(body.kind)
        }
      )
      return { ...result, state: snapshot(caller) }
    },

    carteDiOggi: () => dayDeck(),

    dataEsame: (body, caller) => {
      const ok = setExamDay(boundedText(body.conversationId, 80), body.giorno)
      return { ok, state: snapshot(caller) }
    },

    rispondiCarta: async (body, caller) => {
      const [chat, message] = [boundedText(body.conversationId, 80), boundedText(body.messageId, 80)]
      const ok = await answerCard(chat, message, body.indice, body.saputa === true)
      return { ok, state: snapshot(caller) }
    },

    segnaStudio: async (body, caller) => {
      const ok = await markStudy(
        boundedText(body.conversationId, 80),
        boundedText(body.messageId, 80),
        body.mancate,
        body.sbagliata
      )
      return { ok, state: snapshot(caller) }
    },

    decidiLista: (body, caller) => {
      const done = decideList(
        boundedText(body.conversationId, 80),
        boundedText(body.messageId, 80),
        body.scelta === 'aggiungi'
      )
      const errore = done === 'full' ? computerTexts().lists.full : undefined
      return { ok: done === true, errore, state: snapshot(caller) }
    },

    decidiRevisione: (body, caller) => {
      const ok = decideRevision(
        boundedText(body.conversationId, 80),
        boundedText(body.messageId, 80),
        Number(body.indice),
        body.scelta === 'accepted' || body.scelta === 'rejected' ? body.scelta : 'pending'
      )
      return { ok, state: snapshot(caller) }
    }
  }
}

import type { OperationName } from '../../shared/operations'
import { boundedText } from '../../shared/validate'
import { computerTexts } from '../language'
import { repeatOf, alertOf, cardKindOf } from '../../shared/calendarEvent'
import { decideEvent } from '../eventDecision'
import { decidePlan } from '../planDecision'
import { decideRevision } from '../revisionDecision'
import { markStudy } from '../studyDecision'
import { addListItem, clearListTicked, decideList, tickListItem } from '../tickLists'
import { putInOrder } from '../reorder'
import { cancelTimer } from '../timers'
import { automationsLocked, onlyWithCode, snapshot, type Handler } from './common'

/**
 * Answering the cards under an answer: a plan, a timer, a Calendar event and a revised text; and the lists to
 * tick, with every order put by hand.
 *
 * @returns those handlers
 */
export function cardOps(): Partial<Record<OperationName, Handler>> {
  return {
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

    segnaStudio: (body, caller) => {
      const ok = markStudy(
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

    spuntaLista: (body, caller) => {
      tickListItem(body.listId, body.itemId, body.fatto === true)
      return { ok: true, state: snapshot(caller) }
    },

    aggiungiLista: (body, caller) => {
      const ok = addListItem(body.nome, body.testo)
      return { ok, errore: ok ? undefined : computerTexts().lists.full, state: snapshot(caller) }
    },

    togliFatteLista: (body, caller) => {
      clearListTicked(body.listId)
      return { ok: true, state: snapshot(caller) }
    },

    riordina: (body, caller) => {
      putInOrder(body.kind, body.ids, body.listId)
      return { ok: true, state: snapshot(caller) }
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

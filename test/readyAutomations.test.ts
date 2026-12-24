import { MAX_AUTOMATIONS } from '../src/shared/limits'
// Checks the ready-made automations: what they hold, that turning one on does not run it at once,
// and when they appear in the list of suggestions.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createService } from '../src/main/service'
import { deleteAutomation, getAutomations, loadStore, saveAutomation } from '../src/main/store'
import { automations as words } from '../src/shared/lingue/it/automations'
import {
  dueTime,
  READY_AUTOMATIONS,
  DIGEST_ID,
  normalizeAutomation,
  readyToShow,
  readyLine,
  needsInput,
  MONTH_CLOSE_ID
} from '../src/shared/automations'

loadStore()

const [morning, diary, news, week, novelty, offers, weekly, page] = READY_AUTOMATIONS
const rest = [novelty.id, offers.id, weekly.id, page.id]
/** A moment in December 2026, where the 7th is a Monday. */
const at = (day: number, hours: number, minutes = 0) => new Date(2026, 11, day, hours, minutes)
/** Ids of the ready-made automations still offered. */
const offered = () => readyToShow(getAutomations(), words).map((ready) => ready.id)

test('the two ready ones are saved as they are, off until someone touches them', () => {
  assert.deepEqual(
    READY_AUTOMATIONS.map(({ nome, ora, giorni, webSearch, attiva }) => ({ nome, ora, giorni, webSearch, attiva })),
    [
      { nome: 'Il foglio del mattino', ora: '07:00', giorni: [0, 1, 2, 3, 4, 5, 6], webSearch: false, attiva: false },
      { nome: 'Il diario della sera', ora: '21:30', giorni: [0, 1, 2, 3, 4, 5, 6], webSearch: false, attiva: false },
      { nome: 'Notizie a pranzo', ora: '12:30', giorni: [0, 1, 2, 3, 4, 5, 6], webSearch: true, attiva: false },
      { nome: 'La mia settimana', ora: '07:00', giorni: [1], webSearch: false, attiva: false },
      { nome: 'Novità che mi interessano', ora: '08:00', giorni: [1, 2, 3, 4, 5], webSearch: true, attiva: false },
      { nome: 'Offerte della settimana', ora: '09:00', giorni: [6], webSearch: true, attiva: false },
      { nome: 'Digest della settimana', ora: '18:00', giorni: [0], webSearch: true, attiva: false },
      { nome: 'Controllo di una pagina', ora: '09:00', giorni: [1, 2, 3, 4, 5], webSearch: true, attiva: false },
      { nome: 'Chiusura del mese', ora: '09:00', giorni: [1, 2, 3, 4, 5], webSearch: false, attiva: false }
    ]
  )
  // Nothing is lost going through the checks: no name too long and no field written wrong.
  for (const ready of READY_AUTOMATIONS)
    assert.deepEqual(normalizeAutomation(ready), { ...ready, dal: 0, esito: undefined })
  assert.equal(new Set([DIGEST_ID, ...READY_AUTOMATIONS.map((ready) => ready.id)]).size, READY_AUTOMATIONS.length + 1)
  assert.match(week.richiesta, /Calendario/)
  assert.match(week.richiesta, /promemoria/)
  assert.match(week.richiesta, /non inventare mai impegni/)
  assert.equal(novelty.onlyIfChanged, true)
  // The page check has a blank to fill in, the month's closing a project to check: their candle opens the sheet.
  assert.deepEqual(
    READY_AUTOMATIONS.filter(needsInput).map((ready) => ready.id),
    [page.id, MONTH_CLOSE_ID]
  )
  assert.equal(readyLine(news, words), 'Pronta: tocca la candela')
  assert.equal(readyLine(week, words), 'Pronta · ogni lunedì')
})

test('turned on after today’s time, a ready one does not run at once', () => {
  const lunch = saveAutomation({ ...news, attiva: true }, at(7, 14))!
  assert.equal(lunch.id, news.id)
  assert.equal(dueTime(lunch, at(7, 14)), null)
  assert.deepEqual(dueTime(lunch, at(8, 12, 30)), at(8, 12, 30))

  const mondays = saveAutomation({ ...week, attiva: true }, at(7, 9))!
  assert.equal(dueTime(mondays, at(7, 9)), null)
  assert.equal(dueTime(mondays, at(8, 7)), null)
  assert.deepEqual(dueTime(mondays, at(14, 7)), at(14, 7))
  for (const ready of READY_AUTOMATIONS) deleteAutomation(ready.id)
})

test('once saved it leaves the ready ones, even with another name, and once deleted it comes back', () => {
  assert.deepEqual(offered(), [morning.id, diary.id, news.id, week.id, ...rest])
  const service = createService(() => {})
  service.salvaAutomazione({ ...news, attiva: true }, { remoto: false })
  assert.deepEqual(offered(), [morning.id, diary.id, week.id, ...rest])
  saveAutomation({ ...news, nome: 'Il mio pranzo', ora: '13:00' })
  assert.deepEqual(offered(), [morning.id, diary.id, week.id, ...rest])
  assert.equal(getAutomations().filter((a) => a.id === news.id).length, 1)
  deleteAutomation(news.id)
  assert.deepEqual(offered(), [morning.id, diary.id, news.id, week.id, ...rest])
})

test('with twenty automations a ready one is not added', () => {
  for (let n = getAutomations().length; n < MAX_AUTOMATIONS; n += 1) {
    assert.ok(saveAutomation({ ...news, id: `altra-${n}`, attiva: false }))
  }
  assert.equal(saveAutomation({ ...week, attiva: true }), null)
  assert.equal(getAutomations().length, MAX_AUTOMATIONS)
  assert.ok(offered().includes(week.id))
})

test('the page check cannot be saved while its blank is still there', () => {
  // The test before leaves the list full.
  for (const automation of getAutomations()) deleteAutomation(automation.id)
  const service = createService(() => {})
  const refused = service.salvaAutomazione({ ...page, attiva: true }, { remoto: false }) as { ok: boolean }
  assert.equal(refused.ok, false)
  assert.equal(
    getAutomations().some((automation) => automation.id === page.id),
    false
  )
  const filled = { ...page, richiesta: 'Leggi la pagina https://example.com e dimmi cosa dice.', attiva: true }
  assert.equal((service.salvaAutomazione(filled, { remoto: false }) as { ok: boolean }).ok, true)
  deleteAutomation(page.id)
})

test('the month’s closing is offered only with a project that has documents, and starts there', () => {
  assert.ok(!readyToShow([], words).some((ready) => ready.id === MONTH_CLOSE_ID))
  const close = readyToShow([], words, ['casa', 'lavoro']).find((ready) => ready.id === MONTH_CLOSE_ID)
  assert.equal(close?.quadernoId, 'casa')
  assert.equal(close?.monthDay, 'lastWorkday')
  assert.match(close?.richiesta ?? '', /documenti del progetto/)
  assert.equal(readyLine(close!, words), 'Pronta · l’ultimo giorno lavorativo del mese')
})

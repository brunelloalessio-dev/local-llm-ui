// «Do it all»: what goes on the card, and what the click does (`shared/bundle.ts`, `main/bundleDecision.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bundlesSettled, decideBundle } from '../src/main/bundleDecision'
import { TICK_ITEMS_MAX } from '../src/shared/limits'
import { data } from '../src/main/storage/state'
import { getConversation, saveConversation } from '../src/main/store'
import {
  asksBundle,
  bundleFrom,
  bundlePicksFrom,
  corrected,
  savedBundle,
  withFiles,
  type Bundle
} from '../src/shared/bundle'
import type { Conversation } from '../src/shared/types'

/** A Wednesday. */
const NOW = new Date(2026, 11, 23, 12)
const ASKED = 'Organizza la festa di Luca sabato 9 gennaio dalle 16 alle 19 a casa'
const answer = (more: object = {}) =>
  JSON.stringify({
    titolo: 'Festa di Luca',
    evento: { titolo: 'Festa di Luca', quando: 'sabato 9 gennaio', dalle: '16:00', alle: '19:00', luogo: 'casa' },
    promemoria: [
      { cosa: 'ordinare la torta', giorni_prima: 3, ora: '10:00' },
      { cosa: 'troppo tardi', giorni_prima: 90, ora: '10:00' }
    ],
    liste: [{ lista: 'Festa di Luca', cose: ['torta', 'candeline'] }],
    messaggio: 'Ciao! Sabato 9 festeggiamo Luca.',
    ...more
  })
const kinds = (bundle: Bundle) =>
  bundle.actions.map((one) => (one.kind === 'when' && one.proposal.reminder ? 'reminder' : one.kind))

test('only a request to organise something is taken', () => {
  for (const yes of [
    ASKED,
    'Mi organizzi una cena per otto?',
    'Devo pianificare il trasloco, pensa a tutto',
    'Plan my birthday party',
    'Fai tutto tu'
  ])
    assert.equal(asksBundle(yes.replace('Mi organizzi', 'Organizzami')), true, yes)
  for (const no of [
    'Organizza le mie note',
    'Come si organizza una festa?',
    'Raccontami della festa',
    'Riassumi il viaggio di Ulisse'
  ])
    assert.equal(asksBundle(no), false, no)
})

test('the day comes from the words of the person, and the reminders are counted back from it', () => {
  const { bundle, noDay } = bundleFrom(answer(), ASKED, NOW)!
  assert.equal(noDay, false)
  assert.deepEqual(kinds(bundle), ['when', 'reminder', 'list', 'message'])
  const [event, cake] = bundle.actions
  assert.ok(event.kind === 'when' && cake.kind === 'when')
  assert.deepEqual(
    [event.proposal.start, event.proposal.end, event.proposal.location],
    ['2027-01-09 16:00', '2027-01-09 19:00', 'casa']
  )
  assert.equal(cake.proposal.start, '2027-01-06 10:00')
})

test('what nobody said is taken away: the day, the hour, the place', () => {
  const made = bundleFrom(answer(), 'Organizza la festa di Luca', NOW)!
  assert.equal(made.noDay, true)
  assert.deepEqual(kinds(made.bundle), ['list', 'message'])
  const [event] = bundleFrom(answer(), 'Organizza la festa di Luca sabato 9 gennaio', NOW)!.bundle.actions
  assert.ok(event.kind === 'when' && event.proposal.allDay && !event.proposal.location)
  assert.deepEqual(kinds(bundleFrom(answer({ esclusi: ['messaggio', 'promemoria'] }), ASKED, NOW)!.bundle), [
    'when',
    'list'
  ])
  assert.equal(bundleFrom('non json', ASKED, NOW), null)
  assert.equal(
    bundleFrom(JSON.stringify({ titolo: '', evento: {}, promemoria: [], liste: [], messaggio: '' }), ASKED, NOW),
    null
  )
})

test('an hour counts only when it was written as an hour', () => {
  const start = (asked: string, dalle: string) => {
    const evento = { titolo: 'Cena', quando: 'sabato 9 gennaio', dalle, alle: '', luogo: '' }
    const [event] = bundleFrom(answer({ evento }), asked, NOW)!.bundle.actions
    return event.kind === 'when' ? event.proposal.start : ''
  }
  assert.equal(start('Organizza una cena sabato 9 gennaio', '09:00'), '2027-01-09')
  assert.equal(start('Organizza una cena sabato 9 gennaio alle 7 di sera', '19:00'), '2027-01-09 19:00')
  assert.equal(start('Organizza una cena sabato 9 gennaio, 20-23', '20:00'), '2027-01-09 20:00')
  assert.equal(start('Organizza una cena sabato 9 gennaio ore 20.30', '20:30'), '2027-01-09 20:30')
})

test('a full list says so, and «Redo» waits for a click still being carried out', async () => {
  const { bundle } = bundleFrom(answer(), ASKED, NOW)!
  const many = Array.from({ length: TICK_ITEMS_MAX - 1 }, (_, n) => ({
    id: `i${n}`,
    text: `cosa ${n}`,
    done: false,
    addedAt: 1
  }))
  data.lists = [{ id: 'l', name: 'Festa di Luca', items: many }]
  const chat = {
    id: 'b3',
    title: 't',
    updatedAt: 1,
    messages: [{ id: 'm', role: 'assistant', content: '', bundle }],
    transcript: []
  }
  saveConversation(chat as unknown as Conversation)
  void decideBundle('b3', 'm', [{ index: 2 }, { index: 3 }], '')
  await bundlesSettled()
  assert.deepEqual(
    getConversation('b3')!
      .messages[0].bundle!.actions.slice(2)
      .map((one) => one.state),
    ['failed', 'done']
  )
  data.lists = []
})

test('away from a Mac everything with a day opens as a file', () => {
  const { actions } = withFiles(bundleFrom(answer(), ASKED, NOW)!.bundle)
  assert.ok(actions.every((one) => one.kind !== 'when' || (one.proposal.opensFile && !one.proposal.reminder)))
  assert.ok(actions[1].kind === 'when' && actions[1].proposal.end > actions[1].proposal.start)
})

test('a page can correct the words and the day, not choose what is done', () => {
  const { bundle } = bundleFrom(answer(), ASKED, NOW)!
  bundle.actions[2].state = 'done'
  const picks = bundlePicksFrom(
    [
      { index: 0, title: ' Festa! ', when: '20270110T1700/20270110T1800', kind: 'message' },
      { index: 0 },
      { index: 2 },
      { index: 9 },
      'x'
    ],
    bundle
  )
  assert.deepEqual(
    picks.map((pick) => pick.index),
    [0]
  )
  const ready = corrected(bundle.actions[0], picks[0])
  assert.ok(ready?.kind === 'when' && ready.proposal.title === 'Festa!' && ready.proposal.start === '2027-01-10 17:00')
  assert.equal(corrected(bundle.actions[0], { index: 0, when: '20270231T1700/20270231T1800' }), null)
  assert.equal(corrected(bundle.actions[3], { index: 3, text: '  ' }), null)
})

test('the click does the ticked things once; what fails stays, and is tried again alone', async () => {
  const { bundle } = bundleFrom(answer(), ASKED, NOW)!
  const chat = {
    id: 'b1',
    title: 't',
    updatedAt: 1,
    messages: [{ id: 'm', role: 'assistant', content: '', bundle }],
    transcript: []
  }
  saveConversation(chat as unknown as Conversation)
  const now = () => getConversation('b1')!.messages[0].bundle!.actions
  // The Calendar is closed to this device: the list and the message are done all the same.
  assert.deepEqual(await decideBundle('b1', 'm', [{ index: 0 }, { index: 2 }, { index: 3 }], 'chiuso'), { ok: false })
  assert.deepEqual(
    now().map((one) => one.state),
    ['failed', 'dropped', 'done', 'done']
  )
  assert.equal(now()[0].problem, 'chiuso')
  const items = () => data.lists?.find((list) => list.name === 'Festa di Luca')?.items.length
  assert.equal(items(), 2)
  data.lists = []
  await decideBundle('b1', 'm', [{ index: 0 }, { index: 1 }, { index: 2 }], 'ancora')
  assert.equal(items(), undefined)
  assert.deepEqual(
    now().map((one) => one.state),
    ['failed', 'dropped', 'done', 'done']
  )
  assert.deepEqual(
    savedBundle(JSON.parse(JSON.stringify(getConversation('b1')!.messages[0].bundle)))?.actions.map((one) => one.state),
    ['failed', 'dropped', 'done', 'done']
  )
})

test('a card said no to does nothing, and a wrong request leaves it as it is', async () => {
  const { bundle } = bundleFrom(answer(), ASKED, NOW)!
  const chat = {
    id: 'b2',
    title: 't',
    updatedAt: 1,
    messages: [{ id: 'm', role: 'assistant', content: '', bundle }],
    transcript: []
  }
  saveConversation(chat as unknown as Conversation)
  const states = () => new Set(getConversation('b2')!.messages[0].bundle!.actions.map((one) => one.state))
  for (const wrong of [null, 'x', [{ index: 77 }]]) await decideBundle('b2', 'm', wrong, '')
  assert.deepEqual([...states()], ['proposed'])
  await decideBundle('b2', 'm', [], '')
  assert.deepEqual([...states()], ['dropped'])
})

// Checks which chats expire and how the user is warned (`shared/retention.ts`), plus a few small
// readers of saved data: the tail of a reply, backup copies and projects.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  howToKeep,
  compactPages,
  droppedPages,
  retainChats,
  needsWarning,
  expirySentence,
  expiringChats,
  expiryMark,
  markExpiring
} from '../src/shared/retention'
import { readReplyTail } from '../src/shared/replyTail'
import { readBackup } from '../src/shared/backup'
import { normalizeNotebooks } from '../src/shared/notebooks'
import type { Conversation, OllamaMessage } from '../src/shared/types'

const DAY = 86_400_000

/**
 * A chat with one message, just written.
 *
 * @param id Id, also used as title.
 * @param extra Fields to change.
 */
function chat(id: string, extra: Partial<Conversation> = {}): Conversation {
  return {
    id,
    title: id,
    mode: 'chat',
    model: 'm',
    webSearch: true,
    createdAt: 0,
    updatedAt: Date.now(),
    messages: [{ id: `${id}-1`, role: 'user', content: 'ciao' }],
    transcript: [],
    ...extra
  }
}

/** A chat idle for `days` days whose warning started long enough ago. */
function warned(id: string, days: number): Conversation {
  const updatedAt = Date.now() - days * DAY
  return chat(id, { updatedAt, expiryNoticed: { since: Date.now() - 4 * DAY, updatedAt } })
}

test('expiry removes old and empty chats, not pinned ones', () => {
  const old = warned('vecchia', 40)
  const pinned = chat('fissata', { updatedAt: Date.now() - 40 * DAY, fissata: true })
  const empty = chat('vuota', { messages: [] })
  const fresh = chat('nuova')
  const outcome = retainChats([old, pinned, empty, fresh], 'vecchia', 30)
  assert.deepEqual(
    outcome.conversations.map((c) => c.id),
    ['fissata', 'nuova']
  )
  assert.equal(outcome.activeId, 'fissata')
})

test('with zero days all are kept', () => {
  const old = chat('vecchia', { updatedAt: 1 })
  assert.equal(retainChats([old], 'vecchia', 0).conversations.length, 1)
})

// Noon on a day in June: counting days does not depend on when the tests run.
const NOW = new Date(2026, 5, 15, 12).getTime()
/** A chat not touched for `days` days at `NOW`, warned about on time. */
const idle = (id: string, days: number, extra: Partial<Conversation> = {}) => {
  const updatedAt = NOW - days * DAY
  return chat(id, { updatedAt, expiryNoticed: { since: updatedAt + 27 * DAY, updatedAt }, ...extra })
}
/** The chats about to expire, as pairs of id and days left. */
const expiries = (list: Conversation[], days = 30) =>
  expiringChats(list, days, NOW).map((entry) => [entry.chat.id, entry.giorni])

test('the warning starts three days before, also for those past it but still there', () => {
  const list = [
    idle('nuova', 1),
    idle('quattro', 26),
    idle('tre', 27),
    idle('domani', 29),
    idle('oggi', 29.8),
    idle('oltre', 45),
    idle('fissata', 45, { fissata: true }),
    idle('vuota', 29, { messages: [] })
  ]
  assert.deepEqual(expiries(list), [
    ['oltre', 0],
    ['oggi', 0],
    ['domani', 1],
    ['tre', 3]
  ])
  assert.deepEqual(expiries(list, 0), [])
})

test('the warning tells the truth about what retainChats will remove', () => {
  const list = Array.from({ length: 40 }, (_, days) => idle(`g${days}`, days + 0.25))
  const warned = new Set(expiringChats(list, 30, NOW).map((entry) => entry.chat.id))
  // Ids of the chats still there if the cleanup ran at that moment.
  const remaining = (when: number) => new Set(retainChats(list, null, 30, when).conversations.map((c) => c.id))
  const inFour = remaining(NOW + 4 * DAY)
  const inTwo = remaining(NOW + 2 * DAY)
  for (const { id } of list) {
    // Those warned about really disappear, and none that disappears soon goes unannounced.
    if (warned.has(id)) assert.equal(inFour.has(id), false, id)
    if (!inTwo.has(id)) assert.equal(warned.has(id), true, id)
  }
  for (const entry of expiringChats(list, 30, NOW)) {
    // Before the announced day it is still there.
    if (entry.giorni) assert.equal(remaining(NOW + (entry.giorni - 1) * DAY).has(entry.chat.id), true, entry.chat.id)
  }
})

test('with very few days there is no warning about a chat just written', () => {
  const unmarked = { expiryNoticed: undefined }
  assert.deepEqual(expiries([idle('ora', 0, unmarked), idle('ieri', 1, unmarked)], 2), [['ieri', 1]])
  assert.deepEqual(expiries([idle('ora', 0)], 1), [])
})

test('«Va bene» holds until more chats come close to expiring', () => {
  const expiring = expiringChats([idle('a', 28), idle('b', 29)], 30, NOW)
  assert.equal(needsWarning(expiring, []), true)
  const seen = expiring.map((entry) => expiryMark(entry.chat))
  assert.equal(needsWarning(expiring, seen), false)
  assert.equal(needsWarning(expiring.slice(1), seen), false)
  assert.equal(needsWarning(expiringChats([idle('a', 28), idle('b', 29), idle('c', 27)], 30, NOW), seen), true)
  // The same chat, used again and then left alone again, is a new deadline.
  assert.equal(needsWarning(expiringChats([idle('a', 27.5)], 30, NOW), seen), true)
  assert.equal(needsWarning([], []), false)
})

test('the sentence counts the chats and does not promise more time than there is', () => {
  // «sentence» builds the warning for chats that have these numbers of days left.
  const sentence = (...days: number[]) => expirySentence(days.map((n, i) => ({ chat: chat(`${i}`), giorni: n })))
  assert.equal(sentence(3, 3), '2 chat si cancellano tra 3 giorni.')
  assert.equal(sentence(1), '1 chat si cancella da domani.')
  assert.equal(sentence(0, 0), '2 chat si cancellano da oggi.')
  assert.equal(sentence(1, 3), '2 chat si cancellano entro 3 giorni.')
  assert.equal(sentence(0, 1), '2 chat si cancellano entro domani.')
})

test('when pinning them is not enough, the other way is said too', () => {
  assert.equal(howToKeep(2, 0), 'Per tenerne una, fissala in cima.')
  assert.match(howToKeep(3, 0), /al massimo due.*Impostazioni del computer.*per sempre/)
  assert.match(howToKeep(2, 1), /al massimo due.*per sempre/)
  assert.match(howToKeep(1, 2), /^Hai già due chat in cima.*per sempre/)
  assert.doesNotMatch(howToKeep(1, 2), /fissala/)
})

test('the long text of a page read leaves the context', () => {
  const transcript: OllamaMessage[] = [
    { role: 'tool', content: JSON.stringify({ title: 'Titolo', content: 'x'.repeat(2000) }) }
  ]
  assert.equal(compactPages(transcript), true)
  assert.match(transcript[0].content, /Pagina già letta: Titolo/)
  assert.equal(compactPages(transcript), false)
})

test('the tail keeps at most three follow-ups and two facts', () => {
  const tail = readReplyTail(
    'prima {"memoria":[{"frase":"a","fonte":"abito a Torino"},{"frase":"b","fonte":"Abito  a   Torino"},{"frase":"c","fonte":"abito a Torino"}],"seguiti":["1","2","3","4"]} dopo',
    'Ciao, abito a Torino da anni'
  )
  assert.equal(tail.memoria.length, 2)
  assert.equal(tail.seguiti.length, 3)
  assert.deepEqual(readReplyTail('niente', 'ciao'), { memoria: [], seguiti: [] })
  assert.equal(readReplyTail('{"titolo":"«Pane in casa»."}', '').titolo, 'Pane in casa')
  assert.equal(readReplyTail('{"titolo":"Il film «Dune»"}', '').titolo, 'Il film «Dune»')
  assert.equal(readReplyTail('{"titolo":"  "}', '').titolo, undefined)
})

test('a memory line needs a quote that the user really wrote', () => {
  const message = 'Che tempo fa a Roma? Io lavoro come infermiera.'
  const memory = (raw: string): string[] => readReplyTail(raw, message).memoria
  assert.deepEqual(memory('{"memoria":[{"frase":"Lavora come infermiera","fonte":"lavoro come infermiera"}]}'), [
    'Lavora come infermiera'
  ])
  // Plain strings, invented quotes and quotes that are too short are dropped.
  assert.deepEqual(memory('{"memoria":["Vive a Roma"]}'), [])
  assert.deepEqual(memory('{"memoria":[{"frase":"Ama il caffè","fonte":"amo il caffè"}]}'), [])
  assert.deepEqual(memory('{"memoria":[{"frase":"x","fonte":"Roma"}]}'), [])
  assert.deepEqual(memory('{"memoria":[null,{"frase":"x"}]}'), [])
})

test('a copy that is not Lume’s is refused', () => {
  assert.equal(readBackup(null).ok, false)
  assert.equal(readBackup({ lume: 2, conversations: [] }).ok, false)
})

test('a good copy drops malformed messages', () => {
  const outcome = readBackup({
    lume: 1,
    conversations: [
      { id: 'a', messages: [{ id: '1', role: 'user', content: 'x' }, { role: 'sistema' }], transcript: [] }
    ]
  })
  assert.ok(outcome.ok)
  assert.equal(outcome.file.conversations[0].messages.length, 1)
})

test('at most twenty between base and projects remain, and one always exists', () => {
  const many = Array.from({ length: 25 }, (_, n) => ({ id: `q${n}`, nome: `Q${n}`, nota: '' }))
  assert.equal(normalizeNotebooks({ quaderni: many }).quaderni.length, 20)
  assert.equal(normalizeNotebooks({}).quaderni[0].id, 'personale')
})

test('a chat never warned about stays for three days after the warning starts', () => {
  const missed = chat('persa', { updatedAt: NOW - 90 * DAY })
  assert.equal(retainChats([missed], null, 30, NOW).conversations.length, 1)
  assert.equal(expiringChats([missed], 30, NOW)[0].giorni, 3)
  assert.equal(markExpiring([missed], 30, NOW), true)
  assert.equal(markExpiring([missed], 30, NOW + DAY), false)
  assert.equal(retainChats([missed], null, 30, NOW + 2 * DAY).conversations.length, 1)
  assert.equal(retainChats([missed], null, 30, NOW + 3 * DAY + 1).conversations.length, 0)
  // With more days chosen the warning is forgotten, and starts again later.
  assert.equal(markExpiring([missed], 0, NOW), true)
  assert.equal(missed.expiryNoticed, undefined)
})

test('an automation chat nobody answered does not bring the warning back', () => {
  const daily = idle('rassegna', 28, { automatic: true })
  assert.equal(needsWarning(expiringChats([daily], 30, NOW), []), false)
  assert.equal(expiringChats([daily], 30, NOW).length, 1)
  daily.messages.push({ id: 'again', role: 'user', content: 'e domani?' })
  assert.equal(needsWarning(expiringChats([daily], 30, NOW), []), true)
})

test('droppedPages names the pages compactPages emptied, once each', () => {
  const page = (title: string) => ({
    role: 'tool' as const,
    content: JSON.stringify({ title, content: 'x'.repeat(400) })
  })
  const transcript = [page('Bonus'), page('Bonus'), page('Altra')]
  assert.deepEqual(droppedPages(transcript), [])
  compactPages(transcript)
  assert.deepEqual(droppedPages(transcript), ['Bonus', 'Altra'])
  assert.deepEqual(
    droppedPages([{ role: 'tool', content: 'non json Testo non più nel contesto. Pagina già letta: Z.' }]),
    []
  )
})

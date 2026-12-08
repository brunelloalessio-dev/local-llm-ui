// Checks which chats expire and how the user is warned (`shared/retention.ts`), plus a few small
// readers of saved data: the tail of a reply, backup copies and projects.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  howToKeep,
  compactPages,
  retainChats,
  needsWarning,
  expirySentence,
  expiringChats,
  expiryMark
} from '../src/shared/retention'
import { readReplyTail } from '../src/shared/replyTail'
import { readBackup } from '../src/shared/backup'
import { normalizeNotebooks } from '../src/shared/notebooks'
import type { Conversation, OllamaMessage } from '../src/shared/types'

const GIORNO = 86_400_000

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

test('la scadenza toglie le chat vecchie e vuote, non quelle fissate', () => {
  const vecchia = chat('vecchia', { updatedAt: Date.now() - 40 * GIORNO })
  const fissata = chat('fissata', { updatedAt: Date.now() - 40 * GIORNO, fissata: true })
  const vuota = chat('vuota', { messages: [] })
  const nuova = chat('nuova')
  const esito = retainChats([vecchia, fissata, vuota, nuova], 'vecchia', 30)
  assert.deepEqual(esito.conversations.map((c) => c.id), ['fissata', 'nuova'])
  assert.equal(esito.activeId, 'fissata')
})

test('con zero giorni si tengono tutte', () => {
  const vecchia = chat('vecchia', { updatedAt: 1 })
  assert.equal(retainChats([vecchia], 'vecchia', 0).conversations.length, 1)
})

// Noon on a day in June: counting days does not depend on when the tests run.
const ADESSO = new Date(2026, 5, 15, 12).getTime()
/** A chat that has not been touched for `giorni` days at `ADESSO`. */
const ferma = (id: string, giorni: number, extra: Partial<Conversation> = {}) =>
  chat(id, { updatedAt: ADESSO - giorni * GIORNO, ...extra })
/** The chats about to expire, as pairs of id and days left. */
const scadenze = (lista: Conversation[], giorni = 30) =>
  expiringChats(lista, giorni, ADESSO).map((voce) => [voce.chat.id, voce.giorni])

test('si avvisa da tre giorni prima, anche di quelle già oltre ma ancora lì', () => {
  const lista = [
    ferma('nuova', 1),
    ferma('quattro', 26),
    ferma('tre', 27),
    ferma('domani', 29),
    ferma('oggi', 29.8),
    ferma('oltre', 45),
    ferma('fissata', 45, { fissata: true }),
    ferma('vuota', 29, { messages: [] })
  ]
  assert.deepEqual(scadenze(lista), [['oltre', 0], ['oggi', 0], ['domani', 1], ['tre', 3]])
  assert.deepEqual(scadenze(lista, 0), [])
})

test('l’avviso dice il vero su cosa toglierà conservaChat', () => {
  const lista = Array.from({ length: 40 }, (_, giorni) => ferma(`g${giorni}`, giorni + 0.25))
  const avvisate = new Set(expiringChats(lista, 30, ADESSO).map((voce) => voce.chat.id))
  // Ids of the chats still there if the cleanup ran at that moment.
  const restano = (quando: number) => new Set(retainChats(lista, null, 30, quando).conversations.map((c) => c.id))
  const traQuattro = restano(ADESSO + 4 * GIORNO)
  const traDue = restano(ADESSO + 2 * GIORNO)
  for (const { id } of lista) {
    // Those warned about really disappear, and none that disappears soon goes unannounced.
    if (avvisate.has(id)) assert.equal(traQuattro.has(id), false, id)
    if (!traDue.has(id)) assert.equal(avvisate.has(id), true, id)
  }
  for (const voce of expiringChats(lista, 30, ADESSO)) {
    // Before the announced day it is still there.
    if (voce.giorni) assert.equal(restano(ADESSO + (voce.giorni - 1) * GIORNO).has(voce.chat.id), true, voce.chat.id)
  }
})

test('con pochissimi giorni non si avvisa di una chat appena scritta', () => {
  assert.deepEqual(scadenze([ferma('ora', 0), ferma('ieri', 1)], 2), [['ieri', 1]])
  assert.deepEqual(scadenze([ferma('ora', 0)], 1), [])
})

test('«Va bene» vale finché non ne entrano altre in scadenza', () => {
  const prima = expiringChats([ferma('a', 28), ferma('b', 29)], 30, ADESSO)
  assert.equal(needsWarning(prima, []), true)
  const visti = prima.map((voce) => expiryMark(voce.chat))
  assert.equal(needsWarning(prima, visti), false)
  assert.equal(needsWarning(prima.slice(1), visti), false)
  assert.equal(needsWarning(expiringChats([ferma('a', 28), ferma('b', 29), ferma('c', 27)], 30, ADESSO), visti), true)
  // The same chat, used again and then left alone again, is a new deadline.
  assert.equal(needsWarning(expiringChats([ferma('a', 27.5)], 30, ADESSO), visti), true)
  assert.equal(needsWarning([], []), false)
})

test('la frase conta le chat e non promette più tempo di quello che c’è', () => {
  // «frase» builds the warning for chats that have these numbers of days left.
  const frase = (...giorni: number[]) => expirySentence(giorni.map((n, i) => ({ chat: chat(`${i}`), giorni: n })))
  assert.equal(frase(3, 3), '2 chat si cancellano tra 3 giorni.')
  assert.equal(frase(1), '1 chat si cancella da domani.')
  assert.equal(frase(0, 0), '2 chat si cancellano da oggi.')
  assert.equal(frase(1, 3), '2 chat si cancellano entro 3 giorni.')
  assert.equal(frase(0, 1), '2 chat si cancellano entro domani.')
})

test('quando fissarle non basta si dice anche l’altra strada', () => {
  assert.equal(howToKeep(2, 0), 'Per tenerne una, fissala in cima.')
  assert.match(howToKeep(3, 0), /al massimo due.*Impostazioni del computer.*per sempre/)
  assert.match(howToKeep(2, 1), /al massimo due.*per sempre/)
  assert.match(howToKeep(1, 2), /^Hai già due chat in cima.*per sempre/)
  assert.doesNotMatch(howToKeep(1, 2), /fissala/)
})

test('il testo lungo di una pagina letta esce dal contesto', () => {
  const transcript: OllamaMessage[] = [
    { role: 'tool', content: JSON.stringify({ title: 'Titolo', content: 'x'.repeat(2000) }) }
  ]
  assert.equal(compactPages(transcript), true)
  assert.match(transcript[0].content, /Pagina già letta: Titolo/)
  assert.equal(compactPages(transcript), false)
})

test('la coda tiene al massimo tre seguiti e due fatti', () => {
  const coda = readReplyTail('prima {"memoria":["a","b","c"],"seguiti":["1","2","3","4"]} dopo')
  assert.equal(coda.memoria.length, 2)
  assert.equal(coda.seguiti.length, 3)
  assert.deepEqual(readReplyTail('niente'), { memoria: [], seguiti: [] })
  assert.equal(readReplyTail('{"titolo":"«Pane in casa»."}').titolo, 'Pane in casa')
  assert.equal(readReplyTail('{"titolo":"Il film «Dune»"}').titolo, 'Il film «Dune»')
  assert.equal(readReplyTail('{"titolo":"  "}').titolo, undefined)
})

test('una copia che non è di Lume viene rifiutata', () => {
  assert.equal(readBackup(null).ok, false)
  assert.equal(readBackup({ lume: 2, conversations: [] }).ok, false)
})

test('una copia buona scarta i messaggi malformati', () => {
  const esito = readBackup({
    lume: 1,
    conversations: [{ id: 'a', messages: [{ id: '1', role: 'user', content: 'x' }, { role: 'sistema' }], transcript: [] }]
  })
  assert.ok(esito.ok)
  assert.equal(esito.file.conversations[0].messages.length, 1)
})

test('restano al massimo venti tra base e progetti, e ne esiste sempre uno', () => {
  const tanti = Array.from({ length: 25 }, (_, n) => ({ id: `q${n}`, nome: `Q${n}`, nota: '' }))
  assert.equal(normalizeNotebooks({ quaderni: tanti }).quaderni.length, 20)
  assert.equal(normalizeNotebooks({}).quaderni[0].id, 'personale')
})

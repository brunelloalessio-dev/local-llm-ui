// Checks the automations screen: creating and changing them, what a phone may do, «Prova ora» and
// the words for days and appointments.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { after, before, test } from 'node:test'
import { replyInProgress } from '../src/main/chat'
import { createService, snapshot } from '../src/main/service'
import {
  getAutomations,
  getConversation,
  getSettings,
  getState,
  loadStore,
  setActive,
  updateSettings
} from '../src/main/store'
import { automations as words } from '../src/shared/lingue/it/automations'
import { nextRunLabel, repeatLabel, lastRunLabel, type Automation } from '../src/shared/automations'
import type { AutomationResult } from '../src/shared/types'

// A fake model that always answers with the news.
const fake = createServer((req, res) => {
  if (req.url === '/api/tags' || req.url === '/api/ps') return void res.end(JSON.stringify({ models: [] }))
  let body = ''
  req.on('data', (chunk) => (body += chunk))
  req.on('end', () => {
    if (JSON.parse(body).stream === false) return void res.end(JSON.stringify({ message: { content: '{}' } }))
    res.end(JSON.stringify({ message: { content: 'Ecco le notizie.' }, done: true }) + '\n')
  })
})

before(async () => {
  await new Promise<void>((ready) => fake.listen(0, '127.0.0.1', ready))
  loadStore()
  updateSettings({ ollamaUrl: `http://127.0.0.1:${(fake.address() as AddressInfo).port}` })
})
after(() => {
  fake.closeAllConnections()
  fake.close()
})

const service = createService(() => {})
// A request from the computer and one from another device.
const here = { remoto: false }
const phone = { remoto: true }
const lunch = { nome: 'Notizie a pranzo', richiesta: 'Le notizie', ora: '12:30', giorni: [1, 2, 3, 4, 5], attiva: true }
/** Calls an automation operation as the screen would. */
const ask = (name: 'salvaAutomazione' | 'eliminaAutomazione' | 'provaAutomazione', body: object, context = here) =>
  service[name](body as Record<string, unknown>, context) as AutomationResult

test('from the computer one creates, changes and deletes, and the screen gets the list', () => {
  const created = ask('salvaAutomazione', lunch)
  assert.equal(created.ok, true)
  const added = created.state.automazioni!.find((a) => a.nome === 'Notizie a pranzo')!
  assert.ok(added.id)
  ask('salvaAutomazione', { ...added, ora: '13:00' })
  assert.equal(getAutomations().find((a) => a.id === added.id)?.ora, '13:00')
  assert.equal(ask('salvaAutomazione', { ...added, giorni: [] }).ok, false)
  ask('eliminaAutomazione', { id: added.id })
  assert.equal(
    snapshot(phone).automazioni.some((a) => a.id === added.id),
    false
  )
})

test('from the phone they change only with the code on, digest included', () => {
  updateSettings({ richiediCodice: false })
  const refused = ask('salvaAutomazione', { ...lunch, id: 'dal-telefono' }, phone)
  assert.equal(refused.ok, false)
  assert.match(refused.errore!, /codice d’accesso/)
  assert.equal(ask('eliminaAutomazione', { id: 'digest' }, phone).ok, false)
  service.saveSettings({ digestOra: '06:00' }, phone)
  assert.equal(getSettings().digestOra, '')
  assert.ok(getAutomations().some((a) => a.id === 'digest' && !a.attiva))

  updateSettings({ richiediCodice: true })
  assert.equal(ask('salvaAutomazione', { ...lunch, id: 'dal-telefono' }, phone).ok, true)
  service.saveSettings({ digestOra: '06:00' }, phone)
  assert.equal(getSettings().digestOra, '06:00')
  updateSettings({ richiediCodice: false, digestOra: '' })
})

test('«Prova ora» writes in a new chat without counting as an appointment', async () => {
  ask('salvaAutomazione', { ...lunch, id: 'prova' })
  setActive(null)
  const outcome = ask('provaAutomazione', { id: 'prova' }, phone)
  assert.equal(outcome.ok, true)
  assert.equal(ask('provaAutomazione', { id: 'prova' }).ok, false, 'mentre scrive non ne parte un’altra')
  for (let attempt = 0; attempt < 200 && replyInProgress(); attempt += 1) await new Promise((r) => setTimeout(r, 10))
  const chat = getConversation(outcome.chatId!)!
  assert.match(chat.title, /^Notizie a pranzo · /)
  assert.equal(chat.messages.at(-1)?.content, 'Ecco le notizie.')
  assert.equal(chat.digestDel, undefined)
  assert.equal(getState().activeId, null)
  assert.equal(getAutomations().find((a) => a.id === 'prova')?.esito, undefined)
  assert.equal(ask('provaAutomazione', { id: 'sparita' }).ok, false)
})

test('days and appointments are said in words', () => {
  assert.equal(repeatLabel([0, 1, 2, 3, 4, 5, 6], words), 'Ogni giorno')
  assert.equal(repeatLabel([1, 2, 3, 4, 5], words), 'Dal lunedì al venerdì')
  assert.equal(repeatLabel([0, 6], words), 'Sabato e domenica')
  assert.equal(repeatLabel([1], words), 'Ogni lunedì')
  assert.equal(repeatLabel([0, 3, 1], words), 'Lun, mer, dom')

  // 7 December 2026 is a Monday.
  /** A moment in December 2026. */
  const at = (day: number, hour: number) => new Date(2026, 11, day, hour, 0)
  const base: Automation = { ...lunch, id: 'x', quadernoId: '', webSearch: true, mode: 'chat', dal: at(7, 9).getTime() }
  assert.equal(nextRunLabel(base, at(7, 9), words), 'Oggi')
  assert.equal(nextRunLabel(base, at(7, 12), words), 'Oggi')
  assert.equal(nextRunLabel(base, at(7, 13), words), 'Parte appena può')
  assert.equal(nextRunLabel({ ...base, dal: at(7, 13).getTime() }, at(7, 13), words), 'Domani')
  assert.equal(nextRunLabel({ ...base, giorni: [1], dal: at(7, 13).getTime() }, at(7, 13), words), 'Lunedì')
  assert.equal(nextRunLabel({ ...base, attiva: false }, at(7, 9), words), 'Spenta')
  const done = { giorno: '2026-12-07', tentativi: 1, fatto: true, quando: at(7, 8).getTime() }
  assert.equal(nextRunLabel({ ...base, esito: done }, at(7, 9), words), 'Domani')

  assert.equal(lastRunLabel(base, at(7, 9), words), 'Non è ancora partita da sola.')
  assert.equal(lastRunLabel({ ...base, esito: done }, at(7, 9), words), 'Ultima volta: oggi alle 08:00.')
  assert.equal(
    lastRunLabel({ ...base, esito: { ...done, fatto: false } }, at(8, 9), words),
    'Provata il 07/12 alle 08:00: non è ancora riuscita.'
  )
})

test('the watched folder is chosen from the computer: a phone with the code cannot set or change it', () => {
  updateSettings({ richiediCodice: true })
  const made = ask('salvaAutomazione', { ...lunch, folder: '/Users/io/Fatture' })
  const saved = made.state.automazioni!.find((a) => a.folder === '/Users/io/Fatture')!
  assert.ok(saved)
  // The phone can change the request, but the folder stays the one chosen on the computer.
  ask('salvaAutomazione', { ...saved, richiesta: 'Riassumi', folder: '/Users/io/.ssh' }, phone)
  const after = getAutomations().find((a) => a.id === saved.id)!
  assert.equal(after.richiesta, 'Riassumi')
  assert.equal(after.folder, '/Users/io/Fatture')
  // It cannot give itself one either.
  const fromPhone = ask('salvaAutomazione', { ...lunch, nome: 'Dal telefono', folder: '/Users/io' }, phone)
  assert.equal(fromPhone.state.automazioni!.find((a) => a.nome === 'Dal telefono')?.folder, undefined)
  // From the computer, emptying the field takes the permission away.
  ask('salvaAutomazione', { ...after, folder: '' })
  assert.equal(getAutomations().find((a) => a.id === saved.id)?.folder, undefined)
})

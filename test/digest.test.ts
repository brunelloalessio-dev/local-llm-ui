import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { after, before, test } from 'node:test'
import { controllaDigest } from '../src/main/digest'
import { createConversation, getDigest, getState, loadStore, setActive, updateSettings } from '../src/main/store'
import { digestDaFare, giornoLocale } from '../src/shared/digest'

let risposta = 'Ecco il digest.'
const finto = createServer((req, res) => {
  if (req.url === '/api/tags') return void res.end(JSON.stringify({ models: [] }))
  if (req.url === '/api/ps') return void res.end(JSON.stringify({ models: [] }))
  let corpo = ''
  req.on('data', (pezzo) => (corpo += pezzo))
  req.on('end', () => {
    if (JSON.parse(corpo).stream === false) return void res.end(JSON.stringify({ message: { content: '{}' } }))
    res.end(JSON.stringify({ message: { content: risposta }, done: true }) + '\n')
  })
})

before(async () => {
  await new Promise<void>((pronto) => finto.listen(0, '127.0.0.1', pronto))
  loadStore()
  updateSettings({ ollamaUrl: `http://127.0.0.1:${(finto.address() as AddressInfo).port}` })
})
after(() => {
  finto.closeAllConnections()
  finto.close()
})

const alle = (ore: number, minuti = 0) => new Date(2026, 11, 7, ore, minuti)

test('tocca dopo l’ora scelta, una volta al giorno, e non a sera', () => {
  const fatto = { giorno: '2026-12-07', tentativi: 1, fatto: true, quando: 0 }
  assert.equal(digestDaFare('', alle(8)), false)
  assert.equal(digestDaFare('07:30', alle(7, 29)), false)
  assert.equal(digestDaFare('07:30', alle(7, 30)), true)
  assert.equal(digestDaFare('07:30', alle(8), fatto), false)
  assert.equal(digestDaFare('07:30', alle(8), { ...fatto, giorno: '2026-12-06' }), true)
  assert.equal(digestDaFare('07:30', alle(18)), false)
  const andatoMale = { giorno: '2026-12-07', tentativi: 1, fatto: false, quando: alle(8).getTime() }
  assert.equal(digestDaFare('07:30', alle(8, 5), andatoMale), false)
  assert.equal(digestDaFare('07:30', alle(8, 20), andatoMale), true)
  assert.equal(digestDaFare('07:30', alle(9), { ...andatoMale, tentativi: 3 }), false)
})

test('prepara la chat senza spostare quella aperta', async () => {
  const aperta = createConversation()
  setActive(aperta.id)
  // Anche con un progetto scelto, il digest del mattino resta fuori dalle cartelle.
  updateSettings({ digestOra: '07:30', quaderni: [...getState().settings.quaderni, { id: 'casa', nome: 'Casa', nota: '' }], quadernoId: 'casa' })
  let avvisi = 0
  await controllaDigest(alle(7, 31), () => avvisi++)
  assert.equal(avvisi, 1)
  const digest = getState().conversations.find((chat) => chat.digestDel === giornoLocale(alle(7, 31)))
  assert.equal(digest?.title, 'Digest del 07/12')
  assert.equal(digest?.quadernoId, 'personale')
  assert.equal(digest?.messages.at(-1)?.content, 'Ecco il digest.')
  assert.equal(getState().activeId, aperta.id)
  assert.equal(getDigest()?.fatto, true)
  const quante = getState().conversations.length
  await controllaDigest(alle(7, 45), () => avvisi++)
  assert.equal(getState().conversations.length, quante)
  assert.equal(avvisi, 1)
})

test('se va male non lascia chat a metà e riprova più tardi', async () => {
  risposta = ''
  const quante = getState().conversations.length
  const domani = new Date(2026, 11, 8, 7, 31)
  await controllaDigest(domani, () => assert.fail('non c’è niente da annunciare'))
  assert.equal(getState().conversations.length, quante)
  assert.deepEqual({ fatto: getDigest()?.fatto, tentativi: getDigest()?.tentativi }, { fatto: false, tentativi: 1 })
})

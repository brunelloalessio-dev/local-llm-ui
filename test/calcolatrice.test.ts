// Checks the calculator (`shared/calculator.ts`) and how a reply uses it as a tool, against a
// fake Ollama.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { after, before, test } from 'node:test'
import { startChat } from '../src/main/chat'
import { createConversation, getConversation, loadStore, updateSettings } from '../src/main/store'
import { calculate } from '../src/shared/calculator'
import { stepsSummary } from '../src/shared/workSummary'
import type { ChatEvent, ChatStart, OllamaMessage } from '../src/shared/types'

test('fa i conti con le precedenze di scuola, senza le code dei decimali', () => {
  const casi: [string, string][] = [
    ['4873 * 629', '3065117'],
    ['2 + 3 * 4', '14'],
    ['(2 + 3) * 4', '20'],
    ['-2^2', '-4'],
    ['2^3^2', '512'],
    ['2 ** 10', '1024'],
    ['0.1 + 0.2', '0.3'],
    ['2360*0.85*0.93*1.10', '2052.138'],
    ['10 × 3 ÷ 4', '7.5'],
    ['.5 * -4', '-2']
  ]
  for (const [espressione, atteso] of casi) assert.deepEqual(calculate(espressione), { risultato: atteso }, espressione)
  const rata = calculate('18000*0.005/(1-1.005^-48)')
  assert.ok('risultato' in rata && Math.abs(Number(rata.risultato) - 422.73) < 0.005)
  assert.ok('nota' in calculate('123456789 * 987654321'))
})

test('davanti a un conto ambiguo si ferma invece di indovinare', () => {
  const sbagliate = [
    '1.847,30 / 1.22',
    '2360 - 15%',
    '1 847 + 1',
    '2(3+1)',
    '(2+3',
    '2+3)',
    '2 +',
    '5 / (3-3)',
    '9^9999',
    'process.exit(1)',
    '',
    `${'('.repeat(200)}1${')'.repeat(200)}`,
    '1+'.repeat(1500) + '1'
  ]
  for (const espressione of sbagliate) assert.ok('errore' in calculate(espressione), espressione.slice(0, 40))
  assert.ok('errore' in calculate(undefined))
})

// What the fake Ollama received, and how it behaves in the current test: it asks for a
// calculation, refuses tools, or asks for a web search that is off.
type Richiesta = { stream?: boolean; messages: OllamaMessage[]; tools?: { function: { name: string } }[] }
const richieste: Richiesta[] = []
let modo: 'conto' | 'senza-strumenti' | 'ricerca-spenta' = 'conto'
// The fake Ollama: asks for a tool after a user message, answers «Fatto.» after the tool result.
const finto = createServer((req, res) => {
  if (req.url === '/api/tags' || req.url === '/api/ps') return void res.end(JSON.stringify({ models: [] }))
  let corpo = ''
  req.on('data', (pezzo) => (corpo += pezzo))
  req.on('end', () => {
    const richiesta = JSON.parse(corpo) as Richiesta
    if (richiesta.stream === false) return void res.end(JSON.stringify({ message: { content: '{}' } }))
    richieste.push(richiesta)
    if (modo === 'senza-strumenti' && richiesta.tools) {
      res.statusCode = 400
      return void res.end(JSON.stringify({ error: 'registry.ollama.ai/library/m does not support tools' }))
    }
    const chiede = modo !== 'senza-strumenti' && richiesta.messages.at(-1)?.role === 'user'
    const chiamata =
      modo === 'conto'
        ? { name: 'calcola', arguments: { espressione: '1847.30/1.22' } }
        : { name: 'web_search', arguments: { query: 'qualcosa' } }
    const message = chiede ? { content: '', tool_calls: [{ function: chiamata }] } : { content: 'Fatto.' }
    res.end(JSON.stringify({ message, done: true }) + '\n')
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

/**
 * Sends one question in a new chat, with web search off, and waits for the reply.
 *
 * @param n Number that keeps the message ids apart.
 * @returns The events sent, the saved chat and its last message.
 */
async function chiedi(n: number) {
  richieste.length = 0
  const chat = createConversation()
  const eventi: ChatEvent[] = []
  const richiesta: ChatStart = {
    conversationId: chat.id,
    userId: `u${n}`,
    assistantId: `a${n}`,
    text: 'Quanto è l’imponibile?',
    mode: 'chat',
    model: 'm',
    webSearch: false
  }
  await startChat((event) => eventi.push(event), richiesta)
  const salvata = getConversation(chat.id)!
  return { eventi, salvata, risposta: salvata.messages.at(-1)! }
}

test('a web spento il modello ha solo la calcolatrice, e il conto si vede tra i passi', async () => {
  modo = 'conto'
  const { salvata, risposta } = await chiedi(1)
  assert.deepEqual(richieste[0].tools?.map((s) => s.function.name), ['calcola'])
  const risultato = richieste[1].messages.at(-1)!
  assert.equal(risultato.role, 'tool')
  assert.match(risultato.content, /1514\.18/)
  assert.equal(risposta.content, 'Fatto.')
  assert.equal(risposta.traces?.[0].name, 'calcola')
  assert.match(risposta.traces![0].detail, /1847\.30\/1\.22\n= 1514\.18/)
  assert.equal(stepsSummary(risposta.traces!), 'Ho fatto i conti')
  assert.deepEqual(salvata.transcript.map((turno) => turno.role), ['user', 'assistant', 'tool', 'assistant'])
})

test('un modello senza strumenti risponde lo stesso', async () => {
  modo = 'senza-strumenti'
  const { risposta } = await chiedi(2)
  assert.equal(risposta.error, undefined)
  assert.equal(risposta.content, 'Fatto.')
  assert.deepEqual(richieste.map((r) => Boolean(r.tools)), [true, false])
})

test('a web spento una ricerca chiesta lo stesso non parte', async () => {
  modo = 'ricerca-spenta'
  const { salvata, risposta } = await chiedi(3)
  assert.match(salvata.transcript[2].content, /La ricerca web è spenta/)
  assert.equal(risposta.content, 'Fatto.')
})

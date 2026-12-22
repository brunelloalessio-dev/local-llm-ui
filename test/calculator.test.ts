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
import { it } from '../src/shared/lingue/it'
import type { ChatEvent, ChatStart, OllamaMessage } from '../src/shared/types'

test('does sums with school precedence, without decimal tails', () => {
  const cases: [string, string][] = [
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
  for (const [expression, expected] of cases)
    assert.deepEqual(calculate(expression), { risultato: expected }, expression)
  const payment = calculate('18000*0.005/(1-1.005^-48)')
  assert.ok('risultato' in payment && Math.abs(Number(payment.risultato) - 422.73) < 0.005)
  assert.ok('nota' in calculate('123456789 * 987654321'))
})

test('loan functions: the payment and the compound interest, to the cent, with arguments split by semicolons', () => {
  assert.deepEqual(calculate('rata(150000; 3; 25)'), { risultato: '711.32' })
  assert.deepEqual(calculate('rata(150000;0;25)'), { risultato: '500' })
  assert.deepEqual(calculate('rata(150000; 3; 25)*12'), { risultato: '8535.84' })
  assert.deepEqual(calculate('montante(1000; 2; 10)'), { risultato: '1218.99' })
  assert.deepEqual(calculate('montante(1000; 2; 0.5)'), { risultato: '1009.95' })
  assert.deepEqual(calculate('montante(1000; 0; 10)'), { risultato: '1000' })
  // A bank's own table: 100,000 euro at 4% over 20 years is 605.98 a month.
  assert.deepEqual(calculate('rata(100000; 4; 20)'), { risultato: '605.98' })
  const wrong = [
    'rata(150000; 3)',
    'rata(150000; 3; 25; 1)',
    'rata(-1; 3; 25)',
    'rata(1000; 101; 2)',
    'rata(1000; 3; 0)',
    'rata(1000; 3; 101)',
    'rata(1000; 3; 2.51)',
    'rata(1000; 3,5; 2)',
    'montante(1000; 3; -1)',
    'sqrt(16; 1)',
    '1; 2',
    'rata(1000; 3; 2'
  ]
  for (const expression of wrong) assert.ok('errore' in calculate(expression), expression)
  // Years that make whole months are fine, even as a decimal.
  assert.ok('risultato' in calculate('rata(1000; 3; 2.5)'))
})

test('faced with an ambiguous sum it stops instead of guessing', () => {
  const wrong = [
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
  for (const expression of wrong) assert.ok('errore' in calculate(expression), expression.slice(0, 40))
  assert.ok('errore' in calculate(undefined))
})

// What the fake Ollama received, and how it behaves in the current test: it asks for a
// calculation, refuses tools, or asks for a web search that is off.
type ModelRequest = { stream?: boolean; messages: OllamaMessage[]; tools?: { function: { name: string } }[] }
const requests: ModelRequest[] = []
let mode: 'conto' | 'senza-strumenti' | 'ricerca-spenta' = 'conto'
// The fake Ollama: asks for a tool after a user message, answers «Fatto.» after the tool result.
const fake = createServer((req, res) => {
  if (req.url === '/api/tags' || req.url === '/api/ps') return void res.end(JSON.stringify({ models: [] }))
  let body = ''
  req.on('data', (chunk) => (body += chunk))
  req.on('end', () => {
    const request = JSON.parse(body) as ModelRequest
    if (request.stream === false) return void res.end(JSON.stringify({ message: { content: '{}' } }))
    requests.push(request)
    if (mode === 'senza-strumenti' && request.tools) {
      res.statusCode = 400
      return void res.end(JSON.stringify({ error: 'registry.ollama.ai/library/m does not support tools' }))
    }
    const asks = mode !== 'senza-strumenti' && request.messages.at(-1)?.role === 'user'
    const call =
      mode === 'conto'
        ? { name: 'calcola', arguments: { espressione: '1847.30/1.22' } }
        : { name: 'web_search', arguments: { query: 'qualcosa' } }
    const message = asks ? { content: '', tool_calls: [{ function: call }] } : { content: 'Fatto.' }
    res.end(JSON.stringify({ message, done: true }) + '\n')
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

/**
 * Sends one question in a new chat, with web search off, and waits for the reply.
 *
 * @param n Number that keeps the message ids apart.
 * @returns The events sent, the saved chat and its last message.
 */
async function ask(n: number) {
  requests.length = 0
  const chat = createConversation()
  const events: ChatEvent[] = []
  const request: ChatStart = {
    conversationId: chat.id,
    userId: `u${n}`,
    assistantId: `a${n}`,
    text: 'Quanto è l’imponibile?',
    mode: 'chat',
    model: 'm',
    webSearch: false
  }
  await startChat((event) => events.push(event), request)
  const saved = getConversation(chat.id)!
  return { events, saved, reply: saved.messages.at(-1)! }
}

test('with web off the model has only the calculator, the proposals of an automation and of a memory note, the plan, the search in past chats and the timer, and the sum shows among the steps', async () => {
  mode = 'conto'
  const { saved, reply } = await ask(1)
  assert.deepEqual(
    requests[0].tools?.map((s) => s.function.name),
    [
      'calcola',
      'proponi_automazione',
      'proponi_memoria',
      'converti',
      'calcola_data',
      'controlla_formato',
      'risolvi',
      'scrivi_piano',
      'passo_fatto',
      'cerca_ricordi',
      'imposta_timer',
      'proponi_lista',
      'chiedi_scelta'
    ]
  )
  const result = requests[1].messages.at(-1)!
  assert.equal(result.role, 'tool')
  assert.match(result.content, /1514\.18/)
  assert.equal(reply.content, 'Fatto.')
  assert.equal(reply.traces?.[0].name, 'calcola')
  assert.match(reply.traces![0].detail, /1847\.30\/1\.22\n= 1514\.18/)
  assert.equal(stepsSummary(reply.traces!, it.chat), 'Ho fatto i conti')
  assert.deepEqual(
    saved.transcript.map((turn) => turn.role),
    ['user', 'assistant', 'tool', 'assistant']
  )
})

test('a model without tools answers all the same', async () => {
  mode = 'senza-strumenti'
  const { reply } = await ask(2)
  assert.equal(reply.error, undefined)
  assert.equal(reply.content, 'Fatto.')
  assert.deepEqual(
    requests.map((r) => Boolean(r.tools)),
    [true, false]
  )
})

test('with web off a search asked anyway does not start', async () => {
  mode = 'ricerca-spenta'
  const { saved, reply } = await ask(3)
  assert.match(saved.transcript[2].content, /La ricerca web è spenta/)
  assert.equal(reply.content, 'Fatto.')
})

test('statistics over a list split by semicolons: average, median, deviation, mode, percentile, sum, min, max', () => {
  assert.deepEqual(calculate('media(2; 4; 9)'), { risultato: '5' })
  assert.deepEqual(calculate('mediana(3; 1; 9; 4)'), { risultato: '3.5' })
  assert.deepEqual(calculate('devst(2; 4; 4; 4; 5; 5; 7; 9)'), { risultato: '2.1380899352994' })
  assert.deepEqual(calculate('moda(1; 2; 2; 3)'), { risultato: '2' })
  assert.deepEqual(calculate('percentile(90; 1; 2; 3; 4; 5; 6; 7; 8; 9; 10)'), { risultato: '9.1' })
  assert.deepEqual(calculate('somma(1.5; 2.5; 3)'), { risultato: '7' })
  assert.deepEqual(calculate('min(4; -2; 7) + max(4; -2; 7)'), { risultato: '5' })
  assert.deepEqual(calculate('media(10; 20)*1.22'), { risultato: '18.3' })
})

test('a list function with too few values says what it needs', () => {
  assert.ok('errore' in calculate('devst(5)'))
  assert.ok('errore' in calculate('percentile(150; 1; 2)'))
  assert.ok('errore' in calculate('media()'))
})

test('a mode with several values as frequent names them all, and says when no value repeats', () => {
  const tie = calculate('moda(3; 1; 3; 1; 2)')
  assert.ok('risultato' in tie)
  assert.equal(tie.risultato, '1')
  assert.match(tie.nota ?? '', /1; 3/)
  const none = calculate('moda(4; 2; 9)')
  assert.ok('risultato' in none && none.nota)
  assert.doesNotMatch(none.nota, /2; 4; 9/)
  // One value alone is its own mode.
  assert.deepEqual(calculate('moda(4)'), { risultato: '4' })
})

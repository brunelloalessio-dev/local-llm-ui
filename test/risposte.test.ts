// Checks a reply while it is being written: what is in progress, Stop, repeated pieces, titles and
// who falls behind. Uses a fake Ollama.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { after, before, test } from 'node:test'
import { replyInProgress, startChat, stopChat } from '../src/main/chat'
import { indirizzoDiCasa } from '../src/main/annuncio'
import { readFrom, publish, latestNumber } from '../src/main/eventStream'
import { createConversation, getConversation, loadStore, renameConversation, updateSettings } from '../src/main/store'
import { setEntry, appendChunk } from '../src/shared/streamChunks'
import type { ChatEvent, ChatStart } from '../src/shared/types'

/** A fake Ollama that writes half a reply and waits to be told to finish. */
let finisci: () => void = () => {}
/** The reasoning that arrives before the reply, if any. */
let pensiero = ''
/** What it answers to one-shot requests: follow-ups, memory, title. */
let coda = '{}'
const finto = createServer((req, res) => {
  if (req.url === '/api/tags') return void res.end(JSON.stringify({ models: [{ name: 'm' }] }))
  if (req.url === '/api/ps') return void res.end(JSON.stringify({ models: [{ name: 'm' }] }))
  let corpo = ''
  req.on('data', (pezzo) => (corpo += pezzo))
  req.on('end', () => {
    if (JSON.parse(corpo).stream === false) return void res.end(JSON.stringify({ message: { content: coda } }))
    if (pensiero) res.write(JSON.stringify({ message: { thinking: pensiero } }) + '\n')
    res.write(JSON.stringify({ message: { content: 'Mezza ' } }) + '\n')
    finisci = () => res.end(JSON.stringify({ message: { content: 'risposta' }, done: true }) + '\n')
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

/** A simple question in a chat; `n` keeps the message ids apart. */
function richiesta(conversationId: string, n: number): ChatStart {
  return { conversationId, userId: `u${n}`, assistantId: `a${n}`, text: 'ciao', mode: 'chat', model: 'm', webSearch: false }
}

/** Waits up to 2 seconds for a condition, and fails if it never comes true. */
async function finche(condizione: () => boolean) {
  for (let giro = 0; giro < 200 && !condizione(); giro += 1) await new Promise((r) => setTimeout(r, 10))
  assert.ok(condizione())
}

test('mentre scrive si sa quale risposta è in corso, e alla fine non più', async () => {
  const eventi: ChatEvent[] = []
  const chat = createConversation()
  const lavoro = startChat((event) => eventi.push(event), richiesta(chat.id, 1))
  await finche(() => eventi.some((e) => e.type === 'token'))
  assert.deepEqual(replyInProgress(), { conversationId: chat.id, messageId: 'a1' })
  assert.equal(eventi.findIndex((e) => e.type === 'inizio') < eventi.findIndex((e) => e.type === 'token'), true)
  finisci()
  await lavoro
  assert.equal(replyInProgress(), null)
  assert.deepEqual(eventi.filter((e) => e.type === 'done' || e.type === 'coda').map((e) => e.type), ['done', 'coda'])
})

test('dopo Stop il Mac è subito libero', async () => {
  const eventi: ChatEvent[] = []
  const chat = createConversation()
  const lavoro = startChat((event) => eventi.push(event), richiesta(chat.id, 2))
  await finche(() => eventi.some((e) => e.type === 'token'))
  stopChat()
  assert.equal(replyInProgress(), null)
  await lavoro
  assert.ok(eventi.some((e) => e.type === 'aborted'))
})

test('l’inizio è una foto del momento, e i pezzi ripetuti non raddoppiano il testo', async () => {
  const eventi: ChatEvent[] = []
  const chat = createConversation()
  const lavoro = startChat((event) => eventi.push(event), richiesta(chat.id, 3))
  await finche(() => eventi.some((e) => e.type === 'token'))
  finisci()
  await lavoro
  const inizio = eventi.find((e) => e.type === 'inizio')
  assert.equal(inizio?.type === 'inizio' && inizio.conversation.messages.at(-1)?.content, '')
  const pezzi = eventi.filter((e) => e.type === 'token')
  // Applies every piece received to a text, as a screen that already has part of it would.
  const applica = (testo: string) => pezzi.reduce((t, e) => appendChunk(t, e.delta, e.da), testo)
  assert.equal(applica(''), 'Mezza risposta')
  assert.equal(applica('Mezza risposta'), 'Mezza risposta')
  assert.equal(applica('Mezz'), 'Mezza risposta')
  assert.deepEqual(setEntry(['a'], 'a', 0), ['a'])
  assert.deepEqual(setEntry(['a'], 'b', 1), ['a', 'b'])
})

test('il titolo lo sceglie il modello al primo scambio, quello scritto a mano resta', async () => {
  coda = '{"titolo":"Saluti del mattino"}'
  /**
   * Gets one reply in a chat.
   *
   * @param id Chat.
   * @param n Number for the message ids.
   * @param mentreScrive Run while the reply is half written.
   * @returns The `coda` event, with the title if any.
   */
  const rispondi = async (id: string, n: number, mentreScrive = () => {}) => {
    const eventi: ChatEvent[] = []
    const lavoro = startChat((event) => eventi.push(event), richiesta(id, n))
    await finche(() => eventi.some((e) => e.type === 'token'))
    mentreScrive()
    finisci()
    await lavoro
    return eventi.find((e) => e.type === 'coda')
  }
  const chat = createConversation()
  const prima = await rispondi(chat.id, 10)
  assert.equal(prima?.type === 'coda' && prima.titolo, 'Saluti del mattino')
  assert.equal(getConversation(chat.id)?.title, 'Saluti del mattino')

  coda = '{"titolo":"Un altro titolo"}'
  await rispondi(chat.id, 11)
  assert.equal(getConversation(chat.id)?.title, 'Saluti del mattino')

  const mia = createConversation()
  await rispondi(mia.id, 12, () => renameConversation(mia.id, 'Scelto da me'))
  assert.equal(getConversation(mia.id)?.title, 'Scelto da me')
  coda = '{}'
})

test('chi resta indietro riceve il punto di partenza e capisce di aver perso pezzi', () => {
  const partenza = latestNumber()
  for (let i = 0; i < 600; i += 1) publish({ type: 'activity', conversationId: 'x', text: String(i) })
  assert.deepEqual(readFrom(-1).items, [])
  assert.equal(readFrom(partenza).items.length, 500)
  assert.ok(readFrom(partenza).primo > partenza + 1)
})

test('per lume.local si preferisce la Wi-Fi alla VPN', () => {
  // A fake network card with one IPv4 address.
  const rete = (address: string) => [{ address, family: 'IPv4' as const, internal: false, netmask: '', mac: '', cidr: null }]
  assert.equal(indirizzoDiCasa({ utun4: rete('100.64.0.2'), en0: rete('192.168.1.20') }), '192.168.1.20')
  assert.equal(indirizzoDiCasa({ en0: rete('169.254.1.1') }), null)
})

test('di un ragionamento resta quanto è durato, di una risposta senza no', async () => {
  /** Gets one reply and returns how many seconds of reasoning were saved with it. */
  const durata = async (n: number) => {
    const eventi: ChatEvent[] = []
    const chat = createConversation()
    const lavoro = startChat((event) => eventi.push(event), richiesta(chat.id, n))
    await finche(() => eventi.some((e) => e.type === 'token'))
    finisci()
    await lavoro
    return getConversation(chat.id)?.messages.at(-1)?.ragionato
  }
  pensiero = 'Ci penso.'
  assert.equal(await durata(90), 1)
  pensiero = ''
  assert.equal(await durata(91), undefined)
})

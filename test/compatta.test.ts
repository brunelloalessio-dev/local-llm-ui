// Checks «Compatta», the summary that replaces the context of a long chat, against a fake model.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { after, before, test } from 'node:test'
import { compattaConversazione, startChat, stopChat } from '../src/main/chat'
import { createConversation, getConversation, loadStore, rewindLastTurn, saveConversation, updateSettings } from '../src/main/store'
import { testoPerRiassunto } from '../src/shared/riassunto'

/** A fake model that keeps aside what it is asked to summarise; «trattieni» leaves it unanswered. */
let daRiassumere: string[] = []
let trattieni = false
const finto = createServer((req, res) => {
  if (req.url === '/api/tags' || req.url === '/api/ps') return void res.end(JSON.stringify({ models: [] }))
  let corpo = ''
  req.on('data', (pezzo) => (corpo += pezzo))
  req.on('end', () => {
    const chiesto = JSON.parse(corpo)
    if (chiesto.stream) return void res.end(JSON.stringify({ message: { content: 'Va bene.' }, done: true }) + '\n')
    const riassunto = chiesto.messages[0].content.startsWith('Riassumi')
    if (riassunto) daRiassumere.push(chiesto.messages[1].content)
    if (riassunto && trattieni) return
    res.end(JSON.stringify({ message: { content: riassunto ? `riassunto ${daRiassumere.length}` : '{}' } }))
  })
})

before(async () => {
  await new Promise<void>((pronto) => finto.listen(0, '127.0.0.1', pronto))
  loadStore()
  updateSettings({ ollamaUrl: `http://127.0.0.1:${(finto.address() as AddressInfo).port}`, numCtx: 16384 })
})
after(() => {
  finto.closeAllConnections()
  finto.close()
})

let n = 0
/** Sends a message in the chat `id` and waits for the reply. */
async function scrivi(id: string, text: string) {
  n += 1
  await startChat(() => {}, { conversationId: id, userId: `u${n}`, assistantId: `a${n}`, text, mode: 'chat', model: 'm', webSearch: false })
}

/** What the model would read of the chat `id`, turn by turn. */
const contesto = (id: string) => getConversation(id)!.transcript.map((turno) => turno.content)

test('dopo Compatta, Rifai e Modifica non svuotano il contesto', async () => {
  const chat = createConversation()
  await scrivi(chat.id, 'Mi chiamo Ada e abito a Parma')
  await scrivi(chat.id, 'Che tempo fa di solito?')
  assert.deepEqual(await compattaConversazione(chat.id), { ok: true })
  assert.equal(rewindLastTurn(chat.id)?.text, 'Che tempo fa di solito?')
  assert.match(contesto(chat.id)[0], /^Riassunto della chat fin qui/)
  assert.equal(getConversation(chat.id)!.contestoCompatto, true)

  // A turn written after the summary is removed as always, and the summary stays.
  await scrivi(chat.id, 'E in inverno?')
  rewindLastTurn(chat.id)
  assert.equal(contesto(chat.id).length, 2)

  // With the last message removed too, there is nothing left to remember.
  rewindLastTurn(chat.id)
  assert.deepEqual(contesto(chat.id), [])
  assert.equal(getConversation(chat.id)!.contestoCompatto, false)
})

test('una chat lunga si riassume tutta, a parti', async () => {
  const chat = createConversation()
  const conversation = getConversation(chat.id)!
  for (let i = 0; i < 20; i += 1) {
    const role = i % 2 ? 'assistant' : 'user'
    const content = `SEGNO-${i} ${'parola '.repeat(500)}`
    conversation.messages.push({ id: `m${i}`, role, content })
    conversation.transcript.push({ role, content })
  }
  saveConversation(conversation)
  daRiassumere = []
  const passi: string[] = []
  assert.deepEqual(await compattaConversazione(chat.id, (testo) => passi.push(testo)), { ok: true })
  assert.ok(daRiassumere.length > 1)
  const tutto = daRiassumere.join('\n')
  for (let i = 0; i < 20; i += 1) assert.ok(tutto.includes(`SEGNO-${i} `), `manca il messaggio ${i}`)
  assert.equal(passi.length, daRiassumere.length)
  assert.match(contesto(chat.id)[0], /riassunto 1\n\nriassunto 2/)
})

test('al riassunto vanno gli appunti dei documenti, non i risultati grezzi', () => {
  const testo = testoPerRiassunto([
    { role: 'user', content: 'Riassumi\n\nAppunti del documento: la rata è 300 euro' },
    { role: 'tool', content: '{"content":"grezzo"}' },
    { role: 'user', content: 'sollecito', hidden: true },
    { role: 'assistant', content: 'Fatto.' }
  ])
  assert.match(testo, /la rata è 300 euro/)
  assert.doesNotMatch(testo, /grezzo|sollecito/)
})

test('Stop ferma anche il riassunto, e la chat resta com’era', async () => {
  const chat = createConversation()
  await scrivi(chat.id, 'Una domanda abbastanza lunga da riassumere')
  const prima = contesto(chat.id)
  trattieni = true
  const lavoro = compattaConversazione(chat.id)
  await new Promise((resolve) => setTimeout(resolve, 50))
  stopChat()
  assert.deepEqual(await lavoro, { ok: false, errore: 'Riassunto interrotto.' })
  assert.deepEqual(contesto(chat.id), prima)
  trattieni = false
})

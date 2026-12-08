import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { after, before, test } from 'node:test'
import { rispostaInCorso, startChat, stopChat } from '../src/main/chat'
import { indirizzoDiCasa } from '../src/main/annuncio'
import { leggiDa, pubblica, ultimoNumero } from '../src/main/flusso'
import { createConversation, getConversation, loadStore, renameConversation, updateSettings } from '../src/main/store'
import { mettiVoce, unisciPezzo } from '../src/shared/pezzi'
import type { ChatEvent, ChatStart } from '../src/shared/types'

/** Un Ollama finto che scrive mezza risposta e aspetta che le si dica di finire. */
let finisci: () => void = () => {}
/** Il ragionamento che arriva prima della risposta, se c'è. */
let pensiero = ''
/** Quello che risponde alle richieste in un colpo solo: seguiti, memoria, titolo. */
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

function richiesta(conversationId: string, n: number): ChatStart {
  return { conversationId, userId: `u${n}`, assistantId: `a${n}`, text: 'ciao', mode: 'chat', model: 'm', webSearch: false }
}

async function finche(condizione: () => boolean) {
  for (let giro = 0; giro < 200 && !condizione(); giro += 1) await new Promise((r) => setTimeout(r, 10))
  assert.ok(condizione())
}

test('mentre scrive si sa quale risposta è in corso, e alla fine non più', async () => {
  const eventi: ChatEvent[] = []
  const chat = createConversation()
  const lavoro = startChat((event) => eventi.push(event), richiesta(chat.id, 1))
  await finche(() => eventi.some((e) => e.type === 'token'))
  assert.deepEqual(rispostaInCorso(), { conversationId: chat.id, messageId: 'a1' })
  assert.equal(eventi.findIndex((e) => e.type === 'inizio') < eventi.findIndex((e) => e.type === 'token'), true)
  finisci()
  await lavoro
  assert.equal(rispostaInCorso(), null)
  assert.deepEqual(eventi.filter((e) => e.type === 'done' || e.type === 'coda').map((e) => e.type), ['done', 'coda'])
})

test('dopo Stop il Mac è subito libero', async () => {
  const eventi: ChatEvent[] = []
  const chat = createConversation()
  const lavoro = startChat((event) => eventi.push(event), richiesta(chat.id, 2))
  await finche(() => eventi.some((e) => e.type === 'token'))
  stopChat()
  assert.equal(rispostaInCorso(), null)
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
  const applica = (testo: string) => pezzi.reduce((t, e) => unisciPezzo(t, e.delta, e.da), testo)
  assert.equal(applica(''), 'Mezza risposta')
  assert.equal(applica('Mezza risposta'), 'Mezza risposta')
  assert.equal(applica('Mezz'), 'Mezza risposta')
  assert.deepEqual(mettiVoce(['a'], 'a', 0), ['a'])
  assert.deepEqual(mettiVoce(['a'], 'b', 1), ['a', 'b'])
})

test('il titolo lo sceglie il modello al primo scambio, quello scritto a mano resta', async () => {
  coda = '{"titolo":"Saluti del mattino"}'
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
  const partenza = ultimoNumero()
  for (let i = 0; i < 600; i += 1) pubblica({ type: 'activity', conversationId: 'x', text: String(i) })
  assert.deepEqual(leggiDa(-1).items, [])
  assert.equal(leggiDa(partenza).items.length, 500)
  assert.ok(leggiDa(partenza).primo > partenza + 1)
})

test('per lume.local si preferisce la Wi-Fi alla VPN', () => {
  const rete = (address: string) => [{ address, family: 'IPv4' as const, internal: false, netmask: '', mac: '', cidr: null }]
  assert.equal(indirizzoDiCasa({ utun4: rete('100.64.0.2'), en0: rete('192.168.1.20') }), '192.168.1.20')
  assert.equal(indirizzoDiCasa({ en0: rete('169.254.1.1') }), null)
})

test('di un ragionamento resta quanto è durato, di una risposta senza no', async () => {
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

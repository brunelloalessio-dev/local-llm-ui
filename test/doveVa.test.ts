// Checks where a chat goes. With Ollama Cloud the server is on this computer but the chat leaves it:
// the instructions to the model and the warning before sending a file of the computer must know.
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { dialog, type BrowserWindow } from 'electron'
import { startChat } from '../src/main/chat'
import { guardaPercorsi } from '../src/main/fileDelComputer'
import { ollamaStatus } from '../src/main/ollama'
import { createConversation, getSettings, loadStore, updateSettings } from '../src/main/store'
import type { ChatEvent } from '../src/shared/types'

const MODELLI = [
  { name: 'qui:7b' },
  { name: 'grande:120b-cloud' },
  // The name says nothing: only Ollama says that it is remote.
  { name: 'segretario:latest', remote_model: 'enorme:1t', remote_host: 'https://ollama.com:443' }
]
// Model and system prompt of every streamed request.
const risposte: { model: string; system: string }[] = []

const finto = createServer((req, res) => {
  if (req.url === '/api/tags') return void res.end(JSON.stringify({ models: MODELLI }))
  if (req.url === '/api/ps') return void res.end(JSON.stringify({ models: [] }))
  let corpo = ''
  req.on('data', (pezzo) => (corpo += pezzo))
  req.on('end', () => {
    const richiesta = JSON.parse(corpo)
    if (richiesta.stream === false) return void res.end(JSON.stringify({ message: { content: '{}' } }))
    risposte.push({ model: richiesta.model, system: richiesta.messages[0].content })
    res.end(JSON.stringify({ message: { content: 'ok' }, done: true }) + '\n')
  })
})

const cartella = mkdtempSync(join(tmpdir(), 'lume-dove-'))
const nota = join(cartella, 'nota.txt')
writeFileSync(nota, 'pane 3 euro')

// A fake permission box: it keeps the text of the warning and always presses «cancel».
let avviso = ''
Object.assign(dialog, {
  showMessageBox: async (_finestra: unknown, opzioni: { detail?: string }) => {
    avviso = opzioni.detail || ''
    return { response: 2 }
  }
})

before(async () => {
  await new Promise<void>((pronto) => finto.listen(0, '127.0.0.1', pronto))
  loadStore()
  updateSettings({ ollamaUrl: `http://127.0.0.1:${(finto.address() as AddressInfo).port}`, defaultModel: 'qui:7b' })
})
after(() => {
  finto.closeAllConnections()
  finto.close()
  rmSync(cartella, { recursive: true, force: true })
})

test('lo stato dice quali modelli Ollama fa girare altrove', async () => {
  const stato = await ollamaStatus(getSettings())
  assert.deepEqual(stato.remoti, ['segretario:latest'])
  assert.equal(stato.models.length, 3)
})

test('prima di mandare un file avvisa secondo il modello della chat', async () => {
  /** Pastes the file in a message for this model, and returns the warning shown. */
  const chiedi = async (modello: string) => {
    avviso = ''
    await guardaPercorsi({} as BrowserWindow, nota, { documenti: [], foto: false }, modello)
    return avviso
  }
  assert.doesNotMatch(await chiedi('qui:7b'), /uscirà/)
  for (const modello of ['grande:120b-cloud', 'segretario', 'segretario:latest']) {
    assert.match(await chiedi(modello), /Il modello è su Ollama Cloud: il contenuto uscirà/, modello)
  }
  // With no indication, the model of new chats counts.
  updateSettings({ defaultModel: 'grande:120b-cloud' })
  assert.match(await chiedi(''), /uscirà/)
  updateSettings({ defaultModel: 'qui:7b' })
})

test('le istruzioni non promettono un modello in casa se la chat esce, e restano le stesse', async () => {
  /** Sends «ciao» and returns the activity lines shown while answering. */
  const domanda = async (conversationId: string, model: string, n: number) => {
    const eventi: ChatEvent[] = []
    await startChat((evento) => eventi.push(evento), {
      conversationId,
      userId: `u${n}`,
      assistantId: `a${n}`,
      text: 'ciao',
      mode: 'chat',
      model,
      webSearch: false
    })
    return eventi.flatMap((evento) => (evento.type === 'activity' ? [evento.text] : []))
  }
  let n = 0
  for (const model of ['qui:7b', 'grande:120b-cloud', 'segretario:latest']) {
    const chat = createConversation()
    risposte.length = 0
    const passi = await domanda(chat.id, model, ++n)
    await domanda(chat.id, model, ++n)
    assert.equal(risposte.length, 2, model)
    assert.equal(risposte[0].system, risposte[1].system, model)
    const inCasa = model === 'qui:7b'
    assert.equal(/gira sul computer/.test(risposte[0].system), inCasa, model)
    // Only a model from here is loaded on this computer.
    assert.equal(passi.some((passo) => /Lo carico adesso/.test(passo)), inCasa, model)
  }
})

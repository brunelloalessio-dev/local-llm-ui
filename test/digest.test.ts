// Checks the automations as they run, starting with the daily digest: the move from the old setting,
// catching up, retries and one reply at a time. Uses a fake model.
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { app } from 'electron'
import { controllaAutomazioni, type Pronta } from '../src/main/automazioni'
import { startChat } from '../src/main/chat'
import { creaServizio } from '../src/main/servizio'
import {
  createConversation,
  esportaArchivio,
  getAutomazioni,
  getSettings,
  getState,
  importaArchivio,
  loadStore,
  salvaAutomazione,
  setActive,
  updateSettings
} from '../src/main/store'
import { MAX_AUTOMAZIONI, testoPronta, type Automazione } from '../src/shared/automazioni'
import { richiestaDigest } from '../src/shared/digest'

// How the fake model behaves: what it answers and whether it looks switched off.
let risposta = 'Ecco il digest.'
let spento = false
/** On: the answer stays pending until `finisci` is called. */
let trattieni = false
let finisci: (() => void) | null = null
const finto = createServer((req, res) => {
  if (req.url === '/api/tags') {
    if (spento) res.statusCode = 503
    return void res.end(JSON.stringify({ models: [] }))
  }
  if (req.url === '/api/ps') return void res.end(JSON.stringify({ models: [] }))
  let corpo = ''
  req.on('data', (pezzo) => (corpo += pezzo))
  req.on('end', () => {
    if (JSON.parse(corpo).stream === false) return void res.end(JSON.stringify({ message: { content: '{}' } }))
    // Sends the whole answer and closes.
    const scrivi = () => res.end(JSON.stringify({ message: { content: risposta }, done: true }) + '\n')
    if (trattieni) finisci = scrivi
    else scrivi()
  })
})
/** Address of the fake model. */
const indirizzo = () => `http://127.0.0.1:${(finto.address() as AddressInfo).port}`

before(() => new Promise<void>((pronto) => finto.listen(0, '127.0.0.1', pronto)))
after(() => {
  finto.closeAllConnections()
  finto.close()
})

/** A moment in December 2026, where the 7th is a Monday. */
const il = (giorno: number, ore: number, minuti = 0) => new Date(2026, 11, giorno, ore, minuti)
/** The outcome of an automation done at the first attempt on that day. */
const fatto = (giorno: string) => ({ giorno, tentativi: 1, fatto: true, quando: 1 })

/** What an earlier version left in `dati.json`. */
type Prima = { settings?: Record<string, unknown>; digest?: unknown; automazioni?: unknown }

/** A separate computer: with the dati.json left from before, or just installed. */
function parti(prima?: Prima): void {
  const cartella = mkdtempSync(join(app.getPath('temp'), 'caso-'))
  app.setPath('userData', cartella)
  if (prima) {
    const settings = { ollamaUrl: indirizzo(), ...prima.settings }
    writeFileSync(join(cartella, 'dati.json'), JSON.stringify({ conversations: [], activeId: null, ...prima, settings }))
  }
  loadStore()
  if (!prima) updateSettings({ ollamaUrl: indirizzo() })
  risposta = 'Ecco il digest.'
}

/** The saved file, as it is now. */
const suDisco = () => JSON.parse(readFileSync(join(app.getPath('userData'), 'dati.json'), 'utf8'))
/** The digest automation, as it is now. */
const digest = () => getAutomazioni().find((automazione) => automazione.id === 'digest')!
/** The saved chats, as they are now. */
const chat = () => getState().conversations

/**
 * One round of the automation check.
 *
 * @param quando The time to pretend it is.
 * @returns The automations whose reply is ready.
 */
async function giro(quando: Date): Promise<Pronta[]> {
  const pronte: Pronta[] = []
  await controllaAutomazioni(quando, (pronta) => pronte.push(pronta))
  return pronte
}

/** Waits up to 2 seconds for a condition, and fails if it never comes true. */
async function finche(condizione: () => boolean) {
  for (let n = 0; n < 200 && !condizione(); n += 1) await new Promise((r) => setTimeout(r, 10))
  assert.ok(condizione())
}

/**
 * An automation that is on, every day at 07:00, ready to be saved.
 *
 * @param altro Fields to change.
 */
function nuova(altro: Partial<Automazione>) {
  return {
    id: 'a',
    nome: 'Notizie a pranzo',
    richiesta: 'Le notizie di oggi.',
    ora: '07:00',
    giorni: [0, 1, 2, 3, 4, 5, 6],
    quadernoId: '',
    webSearch: true,
    mode: 'chat',
    attiva: true,
    ...altro
  }
}

test('il digest acceso resta acceso alla stessa ora, e nel giorno del passaggio non riparte', async () => {
  parti({ settings: { digestOra: '06:15' }, digest: fatto('2026-12-07') })
  assert.equal(getAutomazioni().length, 1)
  assert.deepEqual(
    { ora: digest().ora, attiva: digest().attiva, esito: digest().esito, richiesta: digest().richiesta },
    { ora: '06:15', attiva: true, esito: fatto('2026-12-07'), richiesta: richiestaDigest(false) }
  )
  assert.equal(getSettings().digestOra, '06:15')
  assert.equal(suDisco().automazioni.length, 1)
  await giro(il(7, 8))
  assert.equal(chat().length, 0)
  await giro(il(8, 6, 15))
  assert.equal(chat().length, 1)
})

test('al passaggio quello di oggi non ancora partito si recupera, quello già fallito tre volte no', async () => {
  parti({ settings: { digestOra: '06:15' }, digest: fatto('2026-12-06') })
  await giro(il(7, 8))
  assert.equal(chat().length, 1)

  parti({ settings: { digestOra: '06:15' }, digest: { giorno: '2026-12-07', tentativi: 3, fatto: false, quando: 1 } })
  await giro(il(7, 8))
  assert.equal(chat().length, 0)
})

test('chi l’aveva spento e chi installa adesso lo trovano spento, alle 07:30', async () => {
  for (const prima of [{ settings: { digestOra: '' }, digest: fatto('2026-12-01') }, undefined]) {
    parti(prima)
    assert.equal(getAutomazioni().length, 1)
    assert.deepEqual({ ora: digest().ora, attiva: digest().attiva }, { ora: '07:30', attiva: false })
    assert.equal(getSettings().digestOra, '')
    assert.equal(suDisco().automazioni.length, 1)
    await giro(il(7, 7, 31))
    assert.equal(chat().length, 0)
  }
})

test('il passaggio si fa una volta sola: un elenco vuoto resta vuoto', async () => {
  parti({ settings: { digestOra: '07:30' }, automazioni: [] })
  loadStore()
  assert.deepEqual(getAutomazioni(), [])
  assert.deepEqual(suDisco().automazioni, [])
  // What is read tells the truth: no digest is on.
  assert.equal(getSettings().digestOra, '')
  await giro(il(7, 7, 31))
  assert.equal(chat().length, 0)
  // Whoever turns it on again from the Settings finds it.
  updateSettings({ digestOra: '07:30' }, il(7, 6))
  assert.equal(digest().attiva, true)
  assert.equal(getSettings().digestOra, '07:30')
})

test('la richiesta del digest resta quella del momento del passaggio', () => {
  const quaderni = [{ id: 'personale', nome: 'Personale', nota: '', fonti: 'https://example.org' }]
  parti({ settings: { quaderni } })
  assert.equal(digest().richiesta, richiestaDigest(true))
  updateSettings({ quaderni: [{ id: 'personale', nome: 'Personale', nota: '' }] })
  loadStore()
  assert.equal(digest().richiesta, richiestaDigest(true))
})

test('acceso o spostato quando l’ora di oggi è già passata, aspetta domani', async () => {
  parti()
  updateSettings({ digestOra: '07:30' }, il(7, 8))
  await giro(il(7, 8, 1))
  assert.equal(chat().length, 0)
  // The Settings save everything again, also what was not touched.
  updateSettings({ ...getSettings() }, il(7, 9))
  assert.equal(digest().dal, il(7, 8).getTime())
  await giro(il(8, 7, 30))
  assert.equal(chat().length, 1)

  // Moved later after it was done: that is enough for today.
  updateSettings({ digestOra: '09:00' }, il(8, 8))
  await giro(il(8, 9))
  assert.equal(chat().length, 1)

  // Moved earlier, to a time already past.
  updateSettings({ digestOra: '06:00' }, il(9, 12))
  await giro(il(9, 12, 1))
  assert.equal(chat().length, 1)
  await giro(il(10, 6))
  assert.equal(chat().length, 2)

  updateSettings({ digestOra: '' }, il(10, 10))
  assert.deepEqual({ ora: digest().ora, attiva: digest().attiva }, { ora: '06:00', attiva: false })
  assert.equal(getSettings().digestOra, '')
  const dal = digest().dal
  updateSettings({ ...getSettings() }, il(10, 11))
  assert.equal(digest().dal, dal)
  updateSettings({ digestOra: '06:00' }, il(11, 8))
  await giro(il(11, 8, 1))
  assert.equal(chat().length, 2)
})

test('prepara la chat senza spostare quella aperta', async () => {
  parti()
  const aperta = createConversation()
  setActive(aperta.id)
  // Even with a project chosen, the morning digest stays out of the folders.
  updateSettings({ quaderni: [...getSettings().quaderni, { id: 'casa', nome: 'Casa', nota: '' }], quadernoId: 'casa' })
  updateSettings({ digestOra: '07:30' }, il(7, 7))
  const pronte = await giro(il(7, 7, 31))
  const preparata = chat().find((item) => item.digestDel === '2026-12-07')!
  assert.deepEqual(pronte.map((pronta) => pronta.chatId), [preparata.id])
  assert.equal(testoPronta(pronte[0].automazione), 'Il digest di oggi è pronto.')
  assert.equal(preparata.title, 'Digest del 07/12')
  assert.equal(preparata.quadernoId, 'personale')
  assert.equal(preparata.mode, 'digest')
  assert.equal(preparata.webSearch, true)
  assert.equal(preparata.messages[0].content, richiestaDigest(false))
  assert.equal(preparata.messages.at(-1)?.content, 'Ecco il digest.')
  assert.equal(getState().activeId, aperta.id)
  assert.equal(digest().esito?.fatto, true)
  const quante = chat().length
  assert.deepEqual(await giro(il(7, 7, 45)), [])
  assert.equal(chat().length, quante)
})

test('se va male riprova più tardi, e solo l’ultima volta lascia la chat', async () => {
  parti()
  updateSettings({ digestOra: '07:30' }, il(7, 7))
  risposta = ''
  assert.deepEqual(await giro(il(7, 7, 31)), [])
  assert.equal(chat().length, 0)
  assert.deepEqual({ fatto: digest().esito?.fatto, tentativi: digest().esito?.tentativi }, { fatto: false, tentativi: 1 })
  await giro(il(7, 7, 40))
  assert.equal(digest().esito?.tentativi, 1)
  await giro(il(7, 7, 46))
  assert.equal(chat().length, 0)
  await giro(il(7, 8, 1))
  assert.equal(digest().esito?.tentativi, 3)
  assert.equal(chat().length, 1)
  assert.ok(chat()[0].messages.at(-1)?.error)
  await giro(il(7, 8, 30))
  assert.equal(chat().length, 1)
})

test('se il modello non risponde il tentativo non conta', async () => {
  parti()
  updateSettings({ digestOra: '07:30' }, il(7, 7))
  spento = true
  await giro(il(7, 7, 31))
  spento = false
  assert.equal(chat().length, 0)
  assert.equal(digest().esito, undefined)
  await giro(il(7, 7, 32))
  assert.equal(digest().esito?.tentativi, 1)
  assert.equal(chat().length, 1)
})

test('una per volta, prima quella che aspetta da più tempo, ognuna nel suo progetto', async () => {
  parti()
  updateSettings({ quaderni: [...getSettings().quaderni, { id: 'casa', nome: 'Casa', nota: '' }] })
  salvaAutomazione(nuova({ id: 'tarda', ora: '08:00', quadernoId: 'casa', mode: 'recap', webSearch: false }), il(7, 6))
  salvaAutomazione(nuova({ id: 'presto', nome: 'Il meteo', quadernoId: 'sparito' }), il(7, 6))

  const [prima] = await giro(il(7, 9))
  assert.equal(chat().length, 1)
  assert.equal(prima.automazione.id, 'presto')
  assert.equal(testoPronta(prima.automazione), '«Il meteo»: la risposta è pronta.')
  assert.deepEqual(
    { title: chat()[0].title, quadernoId: chat()[0].quadernoId, digestDel: chat()[0].digestDel },
    { title: 'Il meteo · 07/12', quadernoId: 'personale', digestDel: undefined }
  )

  const [seconda] = await giro(il(7, 9, 1))
  const tarda = chat().find((item) => item.id === seconda.chatId)!
  assert.deepEqual(
    { title: tarda.title, quadernoId: tarda.quadernoId, mode: tarda.mode, webSearch: tarda.webSearch },
    { title: 'Notizie a pranzo · 07/12', quadernoId: 'casa', mode: 'recap', webSearch: false }
  )
  assert.deepEqual(await giro(il(7, 9, 2)), [])
})

test('quella che non si può salvare non entra', () => {
  parti()
  assert.equal(salvaAutomazione(nuova({ richiesta: '  ' })), null)
  assert.equal(getAutomazioni().length, 1)
  for (let n = 1; n < MAX_AUTOMAZIONI; n += 1) assert.ok(salvaAutomazione(nuova({ id: String(n) })))
  assert.equal(salvaAutomazione(nuova({ id: 'di-troppo' })), null)
  assert.ok(salvaAutomazione(nuova({ id: '1', nome: 'Cambiata' })))
  assert.equal(getAutomazioni().length, MAX_AUTOMAZIONI)
})

test('con una risposta in corso aspetta, e mentre ne scrive una non ne parte un’altra', async () => {
  parti()
  salvaAutomazione(nuova({ id: 'una' }), il(7, 6))
  salvaAutomazione(nuova({ id: 'due' }), il(7, 6))
  trattieni = true
  finisci = null
  const aMano = createConversation()
  const domanda = startChat(() => {}, {
    conversationId: aMano.id,
    userId: 'u',
    assistantId: 'r',
    text: 'ciao',
    mode: 'chat',
    model: 'm',
    webSearch: false
  })
  await finche(() => finisci !== null)
  await giro(il(7, 7))
  assert.equal(chat().length, 1)
  assert.ok(getAutomazioni().every((automazione) => !automazione.esito))
  finisci!()
  await domanda

  finisci = null
  const lavoro = giro(il(7, 7, 1))
  await finche(() => finisci !== null)
  await giro(il(7, 7, 2))
  assert.equal(chat().length, 2)
  trattieni = false
  finisci!()
  assert.equal((await lavoro).length, 1)
})

test('recuperato dopo mezzanotte è il digest di oggi, e stasera tocca di nuovo', async () => {
  parti()
  updateSettings({ digestOra: '23:00' }, il(7, 12))
  await giro(il(8, 2))
  assert.deepEqual(
    { digestDel: chat()[0].digestDel, title: chat()[0].title, appuntamento: digest().esito?.giorno },
    { digestDel: '2026-12-08', title: 'Digest del 08/12', appuntamento: '2026-12-07' }
  )
  await giro(il(8, 2, 30))
  assert.equal(chat().length, 1)
  await giro(il(8, 23))
  assert.equal(chat().length, 2)
})

test('eliminata mentre scrive, non torna un quarto d’ora dopo', async () => {
  parti()
  updateSettings({ digestOra: '07:30' }, il(7, 7))
  trattieni = true
  finisci = null
  const lavoro = giro(il(7, 7, 31))
  await finche(() => finisci !== null)
  await creaServizio(() => {}).deleteConversation({ id: chat()[0].id }, { remoto: false })
  trattieni = false
  assert.deepEqual(await lavoro, [])
  assert.equal(digest().esito?.fatto, true)
  await giro(il(7, 7, 50))
  assert.equal(chat().length, 0)
})

test('rimettere una copia non tocca le automazioni', () => {
  parti()
  updateSettings({ digestOra: '07:30' }, il(7, 7))
  salvaAutomazione(nuova({}), il(7, 7))
  const prima = structuredClone(getAutomazioni())
  assert.ok(importaArchivio(structuredClone(esportaArchivio())).ok)
  loadStore()
  assert.deepEqual(getAutomazioni(), prima)
  assert.equal(getSettings().digestOra, '07:30')
})

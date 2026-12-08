// Checks the automations screen: creating and changing them, what a phone may do, «Prova ora» and
// the words for days and appointments.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { after, before, test } from 'node:test'
import { rispostaInCorso } from '../src/main/chat'
import { creaServizio, fotografia } from '../src/main/servizio'
import { getAutomazioni, getConversation, getSettings, getState, loadStore, setActive, updateSettings } from '../src/main/store'
import { prossimaVolta, quandoRipete, ultimaVolta, type Automazione } from '../src/shared/automazioni'
import type { AutomazioneRisultato } from '../src/shared/types'

// A fake model that always answers with the news.
const finto = createServer((req, res) => {
  if (req.url === '/api/tags' || req.url === '/api/ps') return void res.end(JSON.stringify({ models: [] }))
  let corpo = ''
  req.on('data', (pezzo) => (corpo += pezzo))
  req.on('end', () => {
    if (JSON.parse(corpo).stream === false) return void res.end(JSON.stringify({ message: { content: '{}' } }))
    res.end(JSON.stringify({ message: { content: 'Ecco le notizie.' }, done: true }) + '\n')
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

const servizio = creaServizio(() => {})
// A request from the computer and one from another device.
const qui = { remoto: false }
const telefono = { remoto: true }
const pranzo = { nome: 'Notizie a pranzo', richiesta: 'Le notizie', ora: '12:30', giorni: [1, 2, 3, 4, 5], attiva: true }
/** Calls an automation operation as the screen would. */
const chiedi = (nome: 'salvaAutomazione' | 'eliminaAutomazione' | 'provaAutomazione', corpo: object, chi = qui) =>
  servizio[nome](corpo as Record<string, unknown>, chi) as AutomazioneRisultato

test('dal computer si crea, si cambia e si elimina, e lo schermo riceve l’elenco', () => {
  const creata = chiedi('salvaAutomazione', pranzo)
  assert.equal(creata.ok, true)
  const nuova = creata.state.automazioni!.find((a) => a.nome === 'Notizie a pranzo')!
  assert.ok(nuova.id)
  chiedi('salvaAutomazione', { ...nuova, ora: '13:00' })
  assert.equal(getAutomazioni().find((a) => a.id === nuova.id)?.ora, '13:00')
  assert.equal(chiedi('salvaAutomazione', { ...nuova, giorni: [] }).ok, false)
  chiedi('eliminaAutomazione', { id: nuova.id })
  assert.equal(fotografia(telefono).automazioni.some((a) => a.id === nuova.id), false)
})

test('dal telefono si cambiano solo con il codice acceso, digest compreso', () => {
  updateSettings({ richiediCodice: false })
  const rifiutata = chiedi('salvaAutomazione', { ...pranzo, id: 'dal-telefono' }, telefono)
  assert.equal(rifiutata.ok, false)
  assert.match(rifiutata.errore!, /codice d’accesso/)
  assert.equal(chiedi('eliminaAutomazione', { id: 'digest' }, telefono).ok, false)
  servizio.saveSettings({ digestOra: '06:00' }, telefono)
  assert.equal(getSettings().digestOra, '')
  assert.ok(getAutomazioni().some((a) => a.id === 'digest' && !a.attiva))

  updateSettings({ richiediCodice: true })
  assert.equal(chiedi('salvaAutomazione', { ...pranzo, id: 'dal-telefono' }, telefono).ok, true)
  servizio.saveSettings({ digestOra: '06:00' }, telefono)
  assert.equal(getSettings().digestOra, '06:00')
  updateSettings({ richiediCodice: false, digestOra: '' })
})

test('«Prova ora» scrive in una chat nuova senza contare come appuntamento', async () => {
  chiedi('salvaAutomazione', { ...pranzo, id: 'prova' })
  setActive(null)
  const esito = chiedi('provaAutomazione', { id: 'prova' }, telefono)
  assert.equal(esito.ok, true)
  assert.equal(chiedi('provaAutomazione', { id: 'prova' }).ok, false, 'mentre scrive non ne parte un’altra')
  for (let giro = 0; giro < 200 && rispostaInCorso(); giro += 1) await new Promise((r) => setTimeout(r, 10))
  const chat = getConversation(esito.chatId!)!
  assert.match(chat.title, /^Notizie a pranzo · /)
  assert.equal(chat.messages.at(-1)?.content, 'Ecco le notizie.')
  assert.equal(chat.digestDel, undefined)
  assert.equal(getState().activeId, null)
  assert.equal(getAutomazioni().find((a) => a.id === 'prova')?.esito, undefined)
  assert.equal(chiedi('provaAutomazione', { id: 'sparita' }).ok, false)
})

test('i giorni e gli appuntamenti si dicono a parole', () => {
  assert.equal(quandoRipete([0, 1, 2, 3, 4, 5, 6]), 'Ogni giorno')
  assert.equal(quandoRipete([1, 2, 3, 4, 5]), 'Dal lunedì al venerdì')
  assert.equal(quandoRipete([0, 6]), 'Sabato e domenica')
  assert.equal(quandoRipete([1]), 'Ogni lunedì')
  assert.equal(quandoRipete([0, 3, 1]), 'Lun, mer, dom')

  // 7 December 2026 is a Monday.
  /** A moment in December 2026. */
  const il = (giorno: number, ora: number) => new Date(2026, 11, giorno, ora, 0)
  const base: Automazione = { ...pranzo, id: 'x', quadernoId: '', webSearch: true, mode: 'chat', dal: il(7, 9).getTime() }
  assert.equal(prossimaVolta(base, il(7, 9)), 'Oggi')
  assert.equal(prossimaVolta(base, il(7, 12)), 'Oggi')
  assert.equal(prossimaVolta(base, il(7, 13)), 'Parte appena può')
  assert.equal(prossimaVolta({ ...base, dal: il(7, 13).getTime() }, il(7, 13)), 'Domani')
  assert.equal(prossimaVolta({ ...base, giorni: [1], dal: il(7, 13).getTime() }, il(7, 13)), 'Lunedì')
  assert.equal(prossimaVolta({ ...base, attiva: false }, il(7, 9)), 'Spenta')
  const fatta = { giorno: '2026-12-07', tentativi: 1, fatto: true, quando: il(7, 8).getTime() }
  assert.equal(prossimaVolta({ ...base, esito: fatta }, il(7, 9)), 'Domani')

  assert.equal(ultimaVolta(base, il(7, 9)), 'Non è ancora partita da sola.')
  assert.equal(ultimaVolta({ ...base, esito: fatta }, il(7, 9)), 'Ultima volta: oggi alle 08:00.')
  assert.equal(
    ultimaVolta({ ...base, esito: { ...fatta, fatto: false } }, il(8, 9)),
    'Provata il 07/12 alle 08:00: non è ancora riuscita.'
  )
})

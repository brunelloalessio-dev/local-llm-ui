// Checks the automation the model proposes in a chat: how its call is read, and that nothing is
// created until the user answers the card.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { proposalFromArgs } from '../src/shared/automationProposal'
import { toolsFor } from '../src/main/ollama'
import { createService } from '../src/main/service'
import { getAutomations, getConversation, loadStore, saveConversation, createConversation } from '../src/main/store'

loadStore()

test('a call with a request and a time becomes a proposal, every day by default', () => {
  const result = proposalFromArgs({ richiesta: ' Dimmi le notizie ', ora: '8:30' })
  assert.deepEqual(result, {
    proposta: {
      nome: 'Dimmi le notizie',
      richiesta: 'Dimmi le notizie',
      ora: '08:30',
      giorni: [0, 1, 2, 3, 4, 5, 6],
      webSearch: true
    }
  })
})

test('days may be numbers or Italian names, and the name is cut to 40 characters', () => {
  const result = proposalFromArgs({
    richiesta: 'x',
    ora: '07:00',
    giorni: ['lunedì', 'Mar', 5, 9, 'boh'],
    nome: 'n'.repeat(60),
    cerca_in_rete: false
  })
  assert.ok('proposta' in result)
  assert.deepEqual(result.proposta.giorni, [1, 2, 5])
  assert.equal(result.proposta.nome.length, 40)
  assert.equal(result.proposta.webSearch, false)
})

test('a day of the month makes it monthly; a wrong one is left out', () => {
  const on = (giorno_del_mese: unknown) =>
    'proposta' in proposalFromArgs({ richiesta: 'x', ora: '09:00', giorno_del_mese })
      ? (proposalFromArgs({ richiesta: 'x', ora: '09:00', giorno_del_mese }) as { proposta: { monthDay?: unknown } })
          .proposta.monthDay
      : null
  assert.equal(on(5), 5)
  assert.equal(on('31'), 31)
  assert.equal(on('ultimo'), 'last')
  assert.equal(on('primo_lavorativo'), 'firstWorkday')
  assert.equal(on('Ultimo_lavorativo'), 'lastWorkday')
  assert.equal(on(0), undefined)
  assert.equal(on('32'), undefined)
  assert.equal(on('metà'), undefined)
})

test('without a request or with a wrong time the model is told why', () => {
  assert.ok('errore' in proposalFromArgs({ ora: '08:00' }))
  assert.ok('errore' in proposalFromArgs({ richiesta: 'x', ora: '25:00' }))
  assert.ok('errore' in proposalFromArgs({ richiesta: 'x' }))
})

test('the tool is offered only where an automation can be proposed', () => {
  const names = (canPropose: boolean) => toolsFor(5, true, canPropose).map((tool) => tool.function.name)
  assert.ok(names(true).includes('proponi_automazione'))
  assert.equal(names(false).includes('proponi_automazione'), false)
})

test('the card creates the automation only on «crea», once, and a phone without the code cannot', async () => {
  const service = createService(() => {})
  const chat = createConversation({})
  chat.messages.push({
    id: 'm1',
    role: 'assistant',
    content: 'Ecco',
    automazione: {
      stato: 'proposta',
      proposta: { nome: 'Notizie', richiesta: 'Dimmi le notizie', ora: '08:00', giorni: [1], webSearch: true }
    }
  })
  saveConversation(chat)
  const before = getAutomations().length
  const answer = (choice: string, remoto = false) =>
    service.decidiAutomazione({ conversationId: chat.id, messageId: 'm1', scelta: choice }, { remoto }) as {
      ok: boolean
    }
  // The proposal alone created nothing.
  assert.equal(getAutomations().length, before)
  // Without the code on, a phone cannot create.
  assert.equal(answer('crea', true).ok, false)
  assert.equal(getAutomations().length, before)
  assert.equal(answer('crea').ok, true)
  assert.equal(getAutomations().length, before + 1)
  const created = getAutomations().at(-1)
  assert.deepEqual([created?.nome, created?.ora, created?.attiva], ['Notizie', '08:00', true])
  assert.equal(getConversation(chat.id)?.messages[0].automazione?.stato, 'creata')
  // A second answer, from another screen, does not create it again.
  answer('crea')
  assert.equal(getAutomations().length, before + 1)
})

test('«no» drops the proposal without creating anything', async () => {
  const service = createService(() => {})
  const chat = createConversation({})
  chat.messages.push({
    id: 'm2',
    role: 'assistant',
    content: 'Ecco',
    automazione: {
      stato: 'proposta',
      proposta: { nome: 'A', richiesta: 'b', ora: '09:00', giorni: [2], webSearch: false }
    }
  })
  saveConversation(chat)
  const before = getAutomations().length
  await service.decidiAutomazione({ conversationId: chat.id, messageId: 'm2', scelta: 'no' }, { remoto: false })
  assert.equal(getAutomations().length, before)
  assert.equal(getConversation(chat.id)?.messages[0].automazione?.stato, 'scartata')
})

test('a branch does not keep the open proposal, so it cannot be confirmed twice', async () => {
  const { forkConversation } = await import('../src/main/store')
  const chat = createConversation({})
  chat.messages.push(
    { id: 'u', role: 'user', content: 'x' },
    {
      id: 'a',
      role: 'assistant',
      content: 'y',
      automazione: {
        stato: 'proposta',
        proposta: { nome: 'A', richiesta: 'b', ora: '09:00', giorni: [2], webSearch: false }
      }
    }
  )
  chat.transcript.push({ role: 'user', content: 'x' }, { role: 'assistant', content: 'y' })
  saveConversation(chat)
  const copy = forkConversation(chat.id, 'a')
  assert.equal(copy?.messages.at(-1)?.automazione?.stato, 'scartata')
  assert.equal(getConversation(chat.id)?.messages.at(-1)?.automazione?.stato, 'proposta')
})

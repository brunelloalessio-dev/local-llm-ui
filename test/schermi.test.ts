// Checks that screens are told about changes, and that each one stays on its own chat.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { subscribe } from '../src/main/eventStream'
import { createService } from '../src/main/service'
import { getState, loadStore } from '../src/main/store'
import { stayOn } from '../src/shared/keepActiveChat'
import type { ChatEvent, PersistedState } from '../src/shared/types'

loadStore()

test('chi cambia qualcosa avvisa gli altri schermi, chi guarda soltanto no', async () => {
  const servizio = createService(() => {})
  const eventi: ChatEvent[] = []
  const smetti = subscribe((event) => eventi.push(event))
  /** How many «something changed» notices arrived. */
  const avvisi = () => eventi.filter((event) => event.type === 'cambiato').length
  servizio.createConversation({}, { remoto: true })
  const id = getState().activeId!
  servizio.renameConversation({ id, title: 'Dal telefono' }, { remoto: true })
  assert.equal(avvisi(), 2)
  servizio.setActive({ id }, { remoto: true })
  servizio.getState({}, { remoto: true })
  assert.equal(avvisi(), 2)
  await servizio.compattaChat({ id }, { remoto: true })
  assert.equal(avvisi(), 3)
  smetti()
})

test('uno schermo resta sulla sua chat anche se sul computer è aperta un’altra', () => {
  const snapshot = { activeId: 'telefono', conversations: [{ id: 'telefono' }, { id: 'mia' }] } as PersistedState
  assert.equal(stayOn(snapshot, 'mia').activeId, 'mia')
  assert.equal(stayOn(snapshot, 'cancellata').activeId, 'telefono')
  assert.equal(stayOn(snapshot, null).activeId, 'telefono')
})

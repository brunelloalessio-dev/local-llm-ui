// Checks that screens are told about changes, and that each one stays on its own chat.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { subscribe } from '../src/main/eventStream'
import { createService } from '../src/main/service'
import { getState, loadStore } from '../src/main/store'
import { stayOn } from '../src/shared/keepActiveChat'
import type { ChatEvent, PersistedState } from '../src/shared/types'

loadStore()

test('who changes something tells the other screens, who only looks does not', async () => {
  const service = createService(() => {})
  const events: ChatEvent[] = []
  const unsubscribe = subscribe((event) => events.push(event))
  /** How many «something changed» notices arrived. */
  const notices = () => events.filter((event) => event.type === 'cambiato').length
  service.createConversation({}, { remoto: true })
  const id = getState().activeId!
  service.renameConversation({ id, title: 'Dal telefono' }, { remoto: true })
  assert.equal(notices(), 2)
  service.setActive({ id }, { remoto: true })
  service.getState({}, { remoto: true })
  assert.equal(notices(), 2)
  await service.compattaChat({ id }, { remoto: true })
  assert.equal(notices(), 3)
  unsubscribe()
})

test('a screen stays on its chat even if another is open on the computer', () => {
  const snapshot = { activeId: 'telefono', conversations: [{ id: 'telefono' }, { id: 'mia' }] } as PersistedState
  assert.equal(stayOn(snapshot, 'mia').activeId, 'mia')
  assert.equal(stayOn(snapshot, 'cancellata').activeId, 'telefono')
  assert.equal(stayOn(snapshot, null).activeId, 'telefono')
})

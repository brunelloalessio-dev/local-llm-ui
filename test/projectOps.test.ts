// Checks renaming a project and deleting it with or without its chats.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createService } from '../src/main/service'
import {
  createConversation,
  getSettings,
  getState,
  loadStore,
  saveConversation,
  updateSettings
} from '../src/main/store'
import { projectsOf } from '../src/shared/notebooks'

loadStore()

/** Makes a project and two chats in it, one with a message so that the bin keeps it. */
function projectWithChats(name: string) {
  const id = `p-${name}`
  const { quaderni } = getSettings()
  updateSettings({ quaderni: [...quaderni, { id, nome: name, nota: '' }] })
  const first = createConversation({ quadernoId: id })
  first.messages.push({ id: 'm1', role: 'user', content: 'ciao' })
  saveConversation(first)
  const second = createConversation({ quadernoId: id })
  return { id, chats: [first.id, second.id] }
}

test('renaming a project changes its name and nothing else', () => {
  const service = createService(() => {})
  const { id } = projectWithChats('Vecchio')
  service.rinominaProgetto({ id, name: '  Nuovo   nome ' }, { remoto: true })
  assert.equal(projectsOf(getSettings().quaderni).find((item) => item.id === id)?.nome, 'Nuovo nome')
  service.rinominaProgetto({ id: 'nope', name: 'X' }, { remoto: true })
  service.rinominaProgetto({ id, name: '   ' }, { remoto: true })
  assert.equal(projectsOf(getSettings().quaderni).find((item) => item.id === id)?.nome, 'Nuovo nome')
})

test('deleting a project with its chats sends them to the bin; without, they stay', () => {
  const service = createService(() => {})
  const gone = projectWithChats('Via')
  service.eliminaProgetto({ id: gone.id, withChats: true }, { remoto: true })
  assert.equal(
    projectsOf(getSettings().quaderni).some((item) => item.id === gone.id),
    false
  )
  for (const id of gone.chats)
    assert.equal(
      getState().conversations.some((chat) => chat.id === id),
      false
    )
  assert.equal(
    getState().trash?.some((entry) => entry.chat.id === gone.chats[0]),
    true
  )

  const kept = projectWithChats('Resta')
  service.eliminaProgetto({ id: kept.id, withChats: false }, { remoto: true })
  for (const id of kept.chats)
    assert.equal(
      getState().conversations.some((chat) => chat.id === id),
      true
    )
})

test('the base project cannot be deleted', () => {
  const service = createService(() => {})
  const base = getSettings().quaderni[0].id
  service.eliminaProgetto({ id: base, withChats: true }, { remoto: true })
  assert.equal(
    getSettings().quaderni.some((item) => item.id === base),
    true
  )
})

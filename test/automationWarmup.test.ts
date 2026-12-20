// Checks when the model is loaded ahead of an automation (`main/automationWarmup.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Automation } from '../src/shared/automations'
import { warmTarget } from '../src/main/automationWarmup'
import { defaultSettings } from '../src/main/storage/settings'

process.env.TZ = 'Europe/Rome'

const at = (hours: number, minutes: number) => new Date(2026, 11, 7, hours, minutes)
const lunch: Automation = {
  id: 'a',
  nome: 'Notizie a pranzo',
  richiesta: 'Le notizie di oggi.',
  ora: '12:30',
  giorni: [0, 1, 2, 3, 4, 5, 6],
  quadernoId: '',
  webSearch: true,
  mode: 'chat',
  attiva: true,
  dal: 0
}
const settings = { ...defaultSettings(), defaultModel: 'gemma' }
const status = { online: true, models: ['gemma'], loaded: [] as string[] }

test('the model is loaded in the two minutes before an automation, once it is not in memory', () => {
  assert.deepEqual(warmTarget([lunch], settings, status, at(12, 29)), {
    model: 'gemma',
    planned: at(12, 30).getTime()
  })
  assert.equal(warmTarget([lunch], settings, status, at(12, 20)), null)
  // At the time itself the automation loads it.
  assert.equal(warmTarget([lunch], settings, status, at(12, 30)), null)
  assert.equal(warmTarget([lunch], settings, { ...status, loaded: ['gemma'] }, at(12, 29)), null)
  assert.equal(warmTarget([lunch], settings, { ...status, remoti: ['gemma'] }, at(12, 29)), null)
  assert.equal(warmTarget([lunch], { ...settings, provider: 'openai' }, status, at(12, 29)), null)
  assert.equal(warmTarget([{ ...lunch, attiva: false }], settings, status, at(12, 29)), null)
})

test('an automation with a model of its own loads that one', () => {
  const big = { ...lunch, model: 'big' }
  const both = { ...status, models: ['gemma', 'big'] }
  assert.deepEqual(warmTarget([big], settings, both, at(12, 29)), { model: 'big', planned: at(12, 30).getTime() })
  assert.equal(warmTarget([big], settings, { ...both, loaded: ['big'] }, at(12, 29)), null)
  // A model that is not installed is not asked for: the run itself says what is missing.
  assert.equal(warmTarget([big], settings, status, at(12, 29)), null)
})

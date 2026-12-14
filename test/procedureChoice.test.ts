import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PROCEDURES_OFFERED_MAX } from '../src/shared/limits'
import {
  namedInMessage,
  offerableProcedures,
  procedureHint,
  procedureNamed,
  procedureToolDescription
} from '../src/shared/procedureChoice'
import type { SavedPrompt } from '../src/shared/prompts'

const month: SavedPrompt = {
  id: '1',
  nome: 'Chiusura mese',
  testo: '1. Leggi\n2. Somma',
  procedure: true,
  description: 'Chiude il mese'
}
const mail: SavedPrompt = {
  id: '2',
  nome: 'Email',
  testo: 'Rispondi gentile',
  procedure: true,
  description: 'Risponde a una mail'
}
const bare: SavedPrompt = { id: '3', nome: 'Senza riga', testo: '1. A\n2. B', procedure: true }
const ready: SavedPrompt = { id: '4', nome: 'Testo pronto', testo: 'Ciao' }

test('only procedures with a description are offered, sorted by name', () => {
  assert.deepEqual(
    offerableProcedures([mail, bare, ready, month]).map((item) => item.id),
    ['1', '2']
  )
})

test('the list is capped', () => {
  const many = Array.from({ length: PROCEDURES_OFFERED_MAX + 5 }, (_, index) => ({
    ...mail,
    id: `${index}`,
    nome: `P${index}`
  }))
  assert.equal(offerableProcedures(many).length, PROCEDURES_OFFERED_MAX)
})

test('the description names each procedure and what it is for', () => {
  const text = procedureToolDescription([month, mail])
  assert.match(text, /«Chiusura mese»: Chiude il mese/)
  assert.match(text, /«Email»: Risponde a una mail/)
})

test('the name is found whatever the case, quotes and spaces', () => {
  assert.equal(procedureNamed([month, mail], ' «chiusura MESE» ')?.id, '1')
  assert.equal(procedureNamed([month, mail], '"Email"')?.id, '2')
})

test('an unknown or missing name finds nothing', () => {
  assert.equal(procedureNamed([month], 'Altro'), undefined)
  assert.equal(procedureNamed([month], ''), undefined)
  assert.equal(procedureNamed([month], 42), undefined)
})

test('a message that holds every word of one procedure name points to it', () => {
  assert.equal(namedInMessage([month, mail], 'Mi fai la chiusura del MESE di novembre?')?.id, '1')
  assert.equal(namedInMessage([month, mail], 'Chiudi il mese'), undefined)
  assert.match(procedureHint(month), /«Chiusura mese».*segui_procedura/)
})

test('two procedures named at once point to none', () => {
  const twin = { ...month, id: '9', nome: 'Mese' }
  assert.equal(namedInMessage([month, twin], 'chiusura del mese'), undefined)
})

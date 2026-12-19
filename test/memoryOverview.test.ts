import assert from 'node:assert/strict'
import { test } from 'node:test'
import { changeLine, forgetAll, rememberedByProject } from '../src/shared/memoryOverview'

const projects = [
  { id: 'personale', nome: 'Personale', nota: 'Vive a Roma\n\n  Ha due gatti  ', consegna: 'Breve' },
  { id: 'lavoro', nome: 'Lavoro', nota: '   ', consegna: '' }
]

test('only the projects that remember something are listed, with their lines', () => {
  assert.deepEqual(rememberedByProject(projects), [
    { id: 'personale', name: 'Personale', lines: ['Vive a Roma', 'Ha due gatti'] }
  ])
  assert.deepEqual(rememberedByProject([]), [])
})

test('a line is rewritten in place, or taken away when emptied', () => {
  assert.equal(changeLine('Vive a Roma\nHa due gatti', 'Vive a Roma', ' Vive a Milano '), 'Vive a Milano\nHa due gatti')
  assert.equal(changeLine('Vive a Roma\nHa due gatti', 'Ha due gatti', '  '), 'Vive a Roma')
  assert.equal(changeLine('Vive a Roma', 'Non c’è', ''), 'Vive a Roma')
})

test('forgetting all empties every note and keeps the rest of the project', () => {
  const forgotten = forgetAll(projects)
  assert.ok(forgotten.every((project) => project.nota === ''))
  assert.equal(forgotten[0].consegna, 'Breve')
})

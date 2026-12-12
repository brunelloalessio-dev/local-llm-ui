// Checks the changes to the memory note that the model proposes, and what happens when they are accepted.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { applyMemoryChange, memoryFromArgs } from '../src/shared/memoryChange'

const NOTE = 'Vive a Roma\n- Lavora in banca\nPreferisce risposte brevi'

test('only lines that exist can be changed or removed, and new lines must be new', () => {
  const parsed = memoryFromArgs(
    {
      aggiungi: ['Ha un gatto', 'vive a roma'],
      cambia: [
        { da: 'lavora in banca', a: 'Lavora in assicurazioni' },
        { da: 'Riga inventata', a: 'x' }
      ],
      togli: ['Preferisce risposte brevi', 'Non c’è']
    },
    NOTE
  )
  assert.ok('memory' in parsed)
  assert.deepEqual(parsed.memory, {
    add: ['Ha un gatto'],
    change: [{ from: '- Lavora in banca', to: 'Lavora in assicurazioni' }],
    remove: ['Preferisce risposte brevi']
  })
})

test('nothing usable gives an error', () => {
  assert.ok('errore' in memoryFromArgs({ togli: ['Non c’è'] }, NOTE))
  assert.ok('errore' in memoryFromArgs({}, NOTE))
})

test('accepting applies the three kinds of change', () => {
  const note = applyMemoryChange(NOTE, {
    add: ['Ha un gatto'],
    change: [{ from: '- Lavora in banca', to: 'Lavora in assicurazioni' }],
    remove: ['Preferisce risposte brevi']
  })
  assert.equal(note, 'Vive a Roma\nLavora in assicurazioni\nHa un gatto')
})

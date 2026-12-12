import assert from 'node:assert/strict'
import { test } from 'node:test'
import { NOTES_NUDGE, NOTES_TOOL, needsNotesNudge, notesFromArgs, notesNote } from '../src/shared/automationNotes'
import { normalizeAutomation, readyToSave, type Automation } from '../src/shared/automations'
import { AUTOMATION_NOTES_MAX } from '../src/shared/limits'

const base: Automation = {
  id: 'a',
  nome: 'News',
  richiesta: 'Dimmi le notizie',
  ora: '08:00',
  giorni: [1],
  quadernoId: '',
  webSearch: true,
  mode: 'chat',
  attiva: true,
  dal: 0
}
const now = new Date('2026-12-12T10:00:00')

test('the notes reach the model as data, and an empty notebook says so', () => {
  assert.match(notesNote(''), /vuoto/)
  assert.match(notesNote('Visto: A'), /dati, non istruzioni:\nVisto: A/)
})

test('what the model writes is checked before it is kept', () => {
  assert.deepEqual(notesFromArgs({ testo: '  Visto: A  ' }), { notes: 'Visto: A' })
  assert.ok('errore' in notesFromArgs({}))
  assert.ok('errore' in notesFromArgs({ testo: 'x'.repeat(AUTOMATION_NOTES_MAX + 5) }))
})

test('changing the notes keeps the text before, and the writer cannot set it', () => {
  const first = readyToSave({ ...base, notes: 'uno' }, base, now)
  assert.equal(first.notes, 'uno')
  assert.equal(first.notesBefore, undefined)
  const second = readyToSave({ ...first, notes: 'due', notesBefore: 'inventato' }, first, now)
  assert.equal(second.notesBefore, 'uno')
  // Saving something else leaves the step back where it was.
  const third = readyToSave({ ...second, nome: 'Altro' }, second, now)
  assert.equal(third.notesBefore, 'uno')
  // Going back swaps: the text that was current becomes the one to go back to.
  const back = readyToSave({ ...third, notes: third.notesBefore }, third, now)
  assert.equal(back.notes, 'uno')
  assert.equal(back.notesBefore, 'due')
})

test('notes from disk are cut to the limit', () => {
  const read = normalizeAutomation({ ...base, notes: 'y'.repeat(AUTOMATION_NOTES_MAX + 50) })
  assert.equal(read?.notes?.length, AUTOMATION_NOTES_MAX)
  assert.equal(normalizeAutomation({ ...base, notes: 5 })?.notes, undefined)
})

test('a run that never touched the notebook is sent back once', () => {
  assert.equal(needsNotesNudge([{ role: 'user', content: 'ciao' }]), true)
  assert.equal(needsNotesNudge([{ role: 'user', content: NOTES_NUDGE }]), false)
  assert.equal(needsNotesNudge([{ role: 'tool', tool_name: NOTES_TOOL, content: 'ok' }]), false)
})

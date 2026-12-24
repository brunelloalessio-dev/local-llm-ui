// The deadlines the window lists: from every project, without those taken away, and the reminder they propose.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { app } from 'electron'
import { deadlineReminder, hideDeadline, listedDeadlines, remindDeadline } from '../src/main/deadlinesWindow'
import { saveProjectDocuments } from '../src/main/projectDocuments'
import { getSettings, loadStore, updateSettings } from '../src/main/store'
import { OPERATION_NAMES } from '../src/shared/operations'

loadStore()
const now = new Date(2026, 11, 22)
updateSettings({
  calendarWriteOn: false,
  quaderni: [...getSettings().quaderni, { id: 'auto', nome: 'Auto', nota: '' }]
})
const [base] = getSettings().quaderni
saveProjectDocuments(base.id, [
  {
    id: 'a',
    name: 'palestra.pdf',
    text: '[pagina 3]\nScadenza 01/03/2027. Disdetta con preavviso di 60 giorni.',
    addedAt: 1
  }
])
saveProjectDocuments('auto', [{ id: 'b', name: 'polizza.pdf', text: 'La polizza scade il 14/02/2027.', addedAt: 1 }])

test('lists every project from the nearest, and one taken away stays away until it is brought back', () => {
  const list = listedDeadlines(now)
  assert.deepEqual(
    list.map(({ day, kind, project, page }) => [day, kind, project, page]),
    [
      ['2026-12-31', 'cancel', base.nome, 3],
      ['2027-02-14', 'expiry', 'Auto', null],
      ['2027-03-01', 'expiry', base.nome, 3]
    ]
  )
  hideDeadline(list[1].mark, true)
  assert.deepEqual(
    listedDeadlines(now).map(({ day }) => day),
    ['2026-12-31', '2027-03-01']
  )
  // Nothing of the document is written beside the chats.
  assert.doesNotMatch(readFileSync(join(app.getPath('userData'), 'hidden-deadlines.json'), 'utf8'), /polizza|Auto|2027/)
  hideDeadline('../other', true)
  hideDeadline(list[1].mark, false)
  assert.equal(listedDeadlines(now).length, 3)
})

test('the reminder says what and when, and comes before', () => {
  const [cancel] = listedDeadlines(now)
  const proposal = deadlineReminder(cancel, 7, now)
  assert.equal(proposal?.title, 'Ultimo giorno per la disdetta: palestra (31 dicembre)')
  assert.equal(proposal?.start, '2026-12-24')
  assert.equal(proposal?.allDay, true)
  assert.equal(proposal?.notes, 'palestra.pdf · p. 3')
  assert.equal(deadlineReminder(cancel, 30, now), null)
})

test('nothing is written with the switch off or for an unknown mark, and no other device can ask', async (t) => {
  // ! The click looks at the clock by itself: without this the deadlines above are over on 2 March 2027.
  t.mock.timers.enable({ apis: ['Date'], now })
  const [first] = listedDeadlines(new Date())
  assert.deepEqual(await remindDeadline('x', 0), {
    ok: false,
    errore: 'Questa scadenza non c’è più, o quel giorno è passato.'
  })
  assert.match((await remindDeadline(first.mark, 0)).errore ?? '', /Impostazioni/)
  assert.equal(
    OPERATION_NAMES.some((name) => /deadline|scadenz/i.test(name)),
    false
  )
})

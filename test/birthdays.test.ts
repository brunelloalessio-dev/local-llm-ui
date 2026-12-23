// The birthdays of the Contacts: leap years, cards without a year, the week over New Year, and who may turn them on.
import assert from 'node:assert/strict'
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { readBirthdays } from '../src/main/birthdays'
import { SERVER_ONLY_FIELDS } from '../src/main/service/common'
import { defaultSettings } from '../src/main/storage/settings'
import { updateSettings } from '../src/main/store'
import { birthdaysOn, parseBirthdays } from '../src/shared/birthdays'
import { it } from '../src/shared/lingue/it'
import { weekItems, weekSpan } from '../src/shared/week'

const ada = { name: 'Ada', month: 2, day: 29, year: 2000 }

test('who was born on 29 February has their day once every year, on the 28th when there is no 29th', () => {
  const both = (year: number) => birthdaysOn([`${year}-02-28`, `${year}-02-29`, `${year}-03-01`], [ada])
  assert.deepEqual(both(2027), [{ day: '2027-02-28', name: 'Ada', age: 27, leap: true }])
  assert.deepEqual(birthdaysOn(['2028-02-28', '2028-02-29'], [ada]), [{ day: '2028-02-29', name: 'Ada', age: 28 }])
  // 2100 is not a leap year, 2000 was.
  assert.equal(birthdaysOn(['2100-02-28'], [{ ...ada, year: 2050 }])[0].leap, true)
  assert.equal(it.birthdays.line({ name: 'Ada', age: 27, leap: true }), 'Compie gli anni Ada, 27 (è del 29 febbraio)')
})

test('without a year, or with one that cannot be, the age is not said', () => {
  const people = [
    { name: 'Luca', month: 12, day: 26 },
    { name: 'Marta', month: 12, day: 26, year: 1986 },
    { name: 'Oggi', month: 12, day: 26, year: 2026 },
    { name: 'Sbagliato', month: 12, day: 26, year: 1700 }
  ]
  assert.deepEqual(
    birthdaysOn(['2026-12-26'], people).map(({ name, age }) => [name, age]),
    [
      ['Luca', undefined],
      ['Marta', 40],
      ['Oggi', undefined],
      ['Sbagliato', undefined]
    ]
  )
})

test('a week over New Year counts the age of each year, and two cards of one person are one', () => {
  const keys = weekSpan(new Date(2026, 11, 30)).keys
  const found = birthdaysOn(keys, [
    { name: 'Uno', month: 12, day: 31, year: 1990 },
    { name: 'Due', month: 1, day: 2, year: 1990 },
    { name: 'Due', month: 1, day: 2 }
  ])
  assert.deepEqual(
    found.map(({ day, name, age }) => [day, name, age]),
    [
      ['2026-12-31', 'Uno', 36],
      ['2027-01-02', 'Due', 37]
    ]
  )
})

test('what the helper says is checked: a day that does not exist, a name too long, an error', () => {
  const read = parseBirthdays(
    JSON.stringify({
      people: [
        { name: 'Vera', month: 2, day: 29 },
        { name: 'Finta', month: 2, day: 30 },
        { name: 'Finta', month: 13, day: 1 },
        { name: '', month: 1, day: 1 },
        { name: 'x'.repeat(200), month: 1, day: 1, year: '1990', phone: '02' }
      ]
    })
  )
  assert.ok('people' in read)
  assert.deepEqual(read.people, [
    { name: 'Vera', month: 2, day: 29 },
    { name: 'x'.repeat(80), month: 1, day: 1 }
  ])
  assert.deepEqual(parseBirthdays('{"error":"denied"}'), { error: 'denied' })
  assert.deepEqual(parseBirthdays('no'), { error: 'internal' })
})

test('in the week they come first in their day, without a clock', () => {
  const now = new Date(2026, 11, 23)
  const event = { title: 'Pranzo', start: '2026-12-26 12:30', end: '2026-12-26 14:00', allDay: false, calendar: 'Casa' }
  const items = weekItems(now, [event], [], [{ day: '2026-12-26', name: 'Marta', age: 40 }])
  assert.deepEqual(
    items.map(({ kind, title, age }) => [kind, title, age]),
    [
      ['birthday', 'Marta', 40],
      ['event', 'Pranzo', undefined]
    ]
  )
})

test(
  'they are off to begin with, only the computer turns them on, and off the Contacts are not opened',
  { skip: process.platform === 'win32' },
  async () => {
    assert.equal(defaultSettings().birthdaysOn, false)
    assert.ok((SERVER_ONLY_FIELDS as readonly string[]).includes('birthdaysOn'))
    const folder = mkdtempSync(join(tmpdir(), 'fioca-contacts-'))
    const helper = join(folder, 'contacts')
    writeFileSync(
      helper,
      `#!/bin/sh\necho '{"people":[{"name":"Marta","month":12,"day":26,"year":1986}],"cut":false}'\n`
    )
    chmodSync(helper, 0o755)
    process.env.LUME_CONTATTI = helper
    try {
      assert.deepEqual(await readBirthdays(['2026-12-26']), { state: 'off', items: [] })
      updateSettings({ birthdaysOn: true })
      assert.deepEqual(await readBirthdays(['2026-12-26']), {
        state: 'ok',
        items: [{ day: '2026-12-26', name: 'Marta', age: 40 }]
      })
      writeFileSync(helper, `#!/bin/sh\necho '{"error":"denied"}'\n`)
      assert.equal((await readBirthdays(['2026-12-26'])).state, 'denied')
      // ! A test copy without a made-up program never looks for the real one.
      delete process.env.LUME_CONTATTI
      assert.equal((await readBirthdays(['2026-12-26'])).state, 'off')
    } finally {
      updateSettings({ birthdaysOn: false })
      delete process.env.LUME_CONTATTI
      rmSync(folder, { recursive: true, force: true })
    }
  }
)

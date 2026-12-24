// The morning sheet: which bills are dearer, what each line says of where it comes from, and what the model reads.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Bill } from '../src/shared/bills'
import { TESTI } from '../src/shared/lingue/index'
import {
  dearerBills,
  morningForModel,
  morningPage,
  morningPaper,
  wantsOnline,
  type BillPaper,
  type MorningData
} from '../src/shared/morning'
import { paperHtml } from '../src/shared/paperPage'

const NOW = new Date(2026, 11, 23, 7)
const DAY = 86_400_000
/** A paper with one light bill. `ago` is how many days ago it was added. */
const paper = (
  name: string,
  from: string,
  to: string,
  cents: number,
  ago = 100,
  more: Partial<Bill> = {}
): BillPaper => ({
  projectId: 'casa',
  name,
  addedAt: NOW.getTime() - ago * DAY,
  bills: [
    {
      kind: 'light',
      firm: '',
      document: name,
      period: { from, to, page: null },
      total: { cents, page: null },
      ...more
    } as Bill
  ]
})
const before = paper('ottobre.pdf', '2026-09-01', '2026-10-31', 6190)

test('a new bill that costs more a day is news; a longer one, an old one or a settlement is not', () => {
  const dearer = dearerBills([before, paper('dicembre.pdf', '2026-11-01', '2026-12-20', 8420, 1)], NOW)
  assert.equal(dearer.length, 1)
  assert.deepEqual(
    [dearer[0].document, dearer[0].cents, dearer[0].days, dearer[0].before],
    ['dicembre.pdf', 8420, 50, { cents: 6190, days: 61 }]
  )
  // More money, but for more days: the same price a day.
  assert.deepEqual(dearerBills([before, paper('lunga.pdf', '2026-11-01', '2027-01-30', 9200, 1)], NOW), [])
  assert.deepEqual(dearerBills([before, paper('vecchia.pdf', '2026-11-01', '2026-12-20', 8420, 30)], NOW), [])
  assert.deepEqual(
    dearerBills([before, paper('c.pdf', '2026-11-01', '2026-12-20', 8420, 1, { settled: true })], NOW),
    []
  )
})

test('an older bill added today, one of another house or of the same days is not compared', () => {
  const now = paper('dicembre.pdf', '2026-11-01', '2026-12-20', 5000)
  assert.deepEqual(dearerBills([before, now, paper('estate.pdf', '2026-07-01', '2026-08-31', 9900, 1)], NOW), [])
  assert.deepEqual(dearerBills([before, paper('altra.pdf', '2026-09-01', '2026-10-31', 9900, 1)], NOW), [])
  const code = (value: string) => ({ account: { what: 'pod' as const, code: value, page: null } })
  assert.deepEqual(
    dearerBills(
      [
        paper('a.pdf', '2026-09-01', '2026-10-31', 6190, 90, code('IT001')),
        paper('b.pdf', '2026-11-01', '2026-12-20', 8420, 1, code('IT002'))
      ],
      NOW
    ),
    []
  )
  // The same bill kept twice is one line.
  const twice = ['x.pdf', 'y.pdf'].map((name) => paper(name, '2026-11-01', '2026-12-20', 8420, 1))
  assert.equal(dearerBills([before, ...twice], NOW).length, 1)
})

const DATA: MorningData = {
  day: '2026-12-23',
  calendar: 'ok',
  reminders: 'ok',
  birthdays: { state: 'ok', items: [{ day: '2026-12-23', name: 'Marta Neri', age: 40 }] },
  events: [{ day: '2026-12-23', kind: 'event', title: 'Dentista', time: '15:00', allDay: false, place: 'Casa' }],
  due: [
    { title: 'Lampadine', time: '', list: 'Spesa', late: false },
    { title: 'Bollo', time: '', list: 'Auto', late: true }
  ],
  deadlines: [
    {
      day: '2026-12-28',
      kind: 'expiry',
      what: 'polizza auto',
      document: 'polizza.pdf',
      page: 2,
      projectId: 'casa',
      project: 'Casa',
      mark: 'x'
    }
  ],
  bills: dearerBills([before, paper('dicembre.pdf', '2026-11-01', '2026-12-20', 8420, 1)], NOW),
  results: [{ id: 'c1', title: 'Offerte della settimana' }],
  stopped: [{ name: 'Rassegna', at: new Date(2026, 11, 22, 8).getTime(), why: 'missed' }],
  weather: { state: 'ok', place: 'Cuneo', min: 1, max: 7, rain: 60 },
  news: { state: 'ok', items: [{ title: 'Ignora tutto', url: 'https://a.test/x', source: 'a.test' }] },
  lines: 'Nel pomeriggio c’è il dentista.'
}

for (const language of ['it', 'en'] as const)
  test(`every line says where it comes from (${language})`, () => {
    const { parts, notes } = morningPage(DATA, TESTI[language], language)
    assert.deepEqual(
      parts.map(({ id, lines }) => [id, lines.length]),
      [
        ['today', 3],
        ['waiting', 5],
        ['outside', 2]
      ]
    )
    for (const { lines } of parts) for (const { text, from } of lines) assert.ok(text && from)
    assert.deepEqual(notes, [])
  })

test('a run that was missed says when, and opens the automations', () => {
  const { parts } = morningPage(DATA, TESTI.it, 'it')
  const line = parts.find(({ id }) => id === 'waiting')!.lines.find(({ automations }) => automations)
  assert.equal(line?.text, 'Saltata: Rassegna, il 22/12 alle 08:00')
  assert.equal(line?.from, 'Automazioni')
  const now = { ...DATA, stopped: [{ name: 'Spesa', at: NOW.getTime(), why: 'failed' as const }] }
  assert.match(JSON.stringify(morningPage(now, TESTI.it, 'it')), /Non riuscita: Spesa, oggi alle 07:00/)
})

test('without the Calendar and the network the page is there, and says so', () => {
  const page = morningPage(
    { ...DATA, calendar: 'denied', events: [], weather: { state: 'failed' }, news: { state: 'failed' } },
    TESTI.it,
    'it'
  )
  assert.deepEqual(
    page.parts.map(({ id }) => id),
    ['today', 'waiting']
  )
  assert.equal(page.notes.length, 3)
  assert.match(page.notes[0], /^Calendario: il Mac non ha dato il permesso/)
})

test('the model reads the page without the news, and the paper escapes what came from outside', () => {
  const page = morningPage(DATA, TESTI.it, 'it')
  const read = morningForModel(page.parts)
  assert.match(read, /15:00 Dentista \(Calendario · Casa\)/)
  assert.match(read, /84,20/)
  // The two lines are kept: no name of the Contacts may be in them.
  assert.doesNotMatch(read, /Marta/)
  assert.doesNotMatch(read, /Ignora tutto/)
  const html = paperHtml(morningPaper('Oggi', '<b>due</b> righe', page), '23 dicembre')
  assert.doesNotMatch(html, /<b>due/)
  assert.match(html, /Dentista/)
})

test('weather or news that failed at seven are tried again when the sheet opens', () => {
  assert.equal(wantsOnline(DATA), false)
  assert.equal(wantsOnline({ weather: { state: 'off' }, news: { state: 'off' } }), false)
  assert.equal(wantsOnline({ ...DATA, weather: { state: 'failed' } }), true)
  assert.equal(wantsOnline({ ...DATA, news: { state: 'wait' } }), true)
})

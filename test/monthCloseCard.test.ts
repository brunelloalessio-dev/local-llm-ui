import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { MonthCloseRow } from '../src/shared/monthClose'
import { monthCloseEvents } from '../src/shared/monthCloseCard'

const row = (order: number, amount: string | null = '€ 650'): MonthCloseRow => ({
  what: 'Affitto',
  amount,
  due: '20/12/2026',
  document: 'contratto.pdf',
  page: 2,
  order
})
const now = new Date(2026, 11, 16)

describe('monthCloseEvents', () => {
  it('proposes a reminder for each deadline from today on, switchable to the Calendar', () => {
    const events = monthCloseEvents([row(20261201), row(20261216), row(20261220, null)], now, true)
    assert.deepEqual(
      events.map((event) => event.proposal.start),
      ['2026-12-16', '2026-12-20']
    )
    const { title, allDay, reminder, notes } = events[0].proposal
    assert.deepEqual([title, allDay, reminder, notes], ['Affitto · € 650', true, true, 'contratto.pdf · p. 2'])
    assert.equal(events[1].proposal.title, 'Affitto')
    assert.deepEqual(events[0].other, {})
    assert.equal(events[1].other, undefined)
  })

  it('opens files, with no other kind, on a computer without Reminders', () => {
    const [event] = monthCloseEvents([row(20261220)], now, false)
    assert.equal(event.proposal.opensFile, true)
    assert.equal(event.proposal.reminder, undefined)
    assert.equal(event.other, undefined)
  })

  it('skips a day the month does not have', () => {
    assert.deepEqual(monthCloseEvents([row(20270231)], new Date(2027, 0, 5), true), [])
  })
})

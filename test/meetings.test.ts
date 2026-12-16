import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isMeetingName, meetingStamp, meetingsFrom, keepRecordingLinks, sweepPlan } from '../src/shared/meetings'
import { MEETING_PREVIEW } from '../src/shared/limits'

const meeting = (name: string, text: string) => ({ nome: name, testo: text })

test('the file name uses the local clock, including just after midnight', () => {
  assert.equal(meetingStamp(new Date(2026, 11, 16, 0, 30)), '2026-12-16 00.30')
  assert.equal(isMeetingName(`Riunione ${meetingStamp(new Date(2026, 11, 16, 15, 4))}.wav`), true)
})

test('a meeting name is recognised in Italian and in English', () => {
  assert.equal(isMeetingName('Riunione 2026-12-16 15.04.wav'), true)
  assert.equal(isMeetingName('Meeting 2026-12-16 15.04.wav'), true)
  assert.equal(isMeetingName('nota.wav'), false)
  assert.equal(isMeetingName('Riunione senza ora.wav'), false)
})

test('the list keeps the meetings of every chat, newest first, and not other files', () => {
  const lines = meetingsFrom([
    {
      id: 'casa',
      title: 'Casa',
      messages: [
        {
          id: 'm1',
          documento: meeting('Riunione 2026-12-16 09.00.wav', 'Ci vediamo lunedì'),
          documenti: [
            meeting('appunti.txt', 'non è una riunione'),
            meeting('Riunione 2026-12-16 09.00.wav', 'Ci vediamo lunedì')
          ]
        }
      ]
    },
    {
      id: 'lavoro',
      title: 'Lavoro',
      messages: [{ id: 'm2', documenti: [meeting('Meeting 2026-12-16 18.30.wav', 'The budget')] }]
    }
  ])
  assert.deepEqual(
    lines.map((line) => `${line.at} ${line.chat} ${line.text}`),
    ['2026-12-16 18:30 Lavoro The budget', '2026-12-16 09:00 Casa Ci vediamo lunedì']
  )
  assert.equal(lines[1].index, 1)
  assert.equal(lines[0].messageId, 'm2')
})

test('the text shown is cut', () => {
  const lines = meetingsFrom([
    {
      id: 'a',
      title: 'A',
      messages: [{ id: 'm', documento: meeting('Riunione 2026-12-01 10.00.wav', 'a'.repeat(MEETING_PREVIEW + 20)) }]
    }
  ])
  assert.equal(lines[0].text.length, MEETING_PREVIEW)
})

test('a recording goes with its chat, not when a message loses the link', () => {
  const files = ['linked', 'lost', 'gone', 'pinned', 'orphan', 'fresh'].map((name) => ({
    name,
    written: name === 'fresh' ? 100 : 1
  }))
  const plan = sweepPlan(files, {
    named: new Map([['linked', 'here']]),
    chats: new Set(['here']),
    owners: { lost: 'here', gone: 'erased', pinned: '' },
    before: 50
  })
  assert.deepEqual(plan.remove, ['gone', 'orphan'])
  assert.deepEqual(plan.owners, { linked: 'here', lost: 'here', pinned: '' })
})

test('a copy put back keeps the recordings its messages had here', () => {
  const name = 'Riunione 2026-12-16 15.04.wav'
  const chat = (originalPath?: string) => [
    {
      id: 'c',
      title: 't',
      messages: [{ id: 'm', documento: { nome: name, testo: 'x', tagliato: false, originalPath } }]
    }
  ]
  const after = chat()
  keepRecordingLinks(chat('/a/meetings/1.wav'), after)
  assert.equal(after[0].messages[0].documento.originalPath, '/a/meetings/1.wav')
})

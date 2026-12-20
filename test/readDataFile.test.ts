// A data file that is valid JSON but incomplete must still open, so the window never starts empty by mistake.
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { readDataFile } from '../src/main/storage/disk'

/** Writes a data file with this content and reads it back. */
function open(content: unknown) {
  const path = join(mkdtempSync(join(tmpdir(), 'fioca-data-')), 'dati.json')
  writeFileSync(path, typeof content === 'string' ? content : JSON.stringify(content))
  return readDataFile(path)
}

const chat = { id: 'a', title: 'Uno', messages: [], transcript: [] }

test('a file without «conversations» opens with no chats', () => {
  const read = open({ settings: {} })
  assert.ok('state' in read)
  assert.deepEqual(read.state.conversations, [])
  assert.equal(read.state.activeId, null)
})

test('an unknown activeId becomes none, and a known one stays', () => {
  const gone = open({ conversations: [chat], activeId: 'zzz' })
  assert.ok('state' in gone)
  assert.equal(gone.state.activeId, null)
  const kept = open({ conversations: [chat], activeId: 'a' })
  assert.ok('state' in kept)
  assert.equal(kept.state.activeId, 'a')
})

test('a message without «content» opens as it is, and a message without a role is dropped', () => {
  const read = open({
    conversations: [{ ...chat, messages: [{ role: 'user' }, { content: 'orphan' }] }],
    activeId: 'a'
  })
  assert.ok('state' in read)
  assert.equal(read.state.conversations[0].messages.length, 1)
  assert.equal(read.state.conversations[0].messages[0].content, '')
})

test('text that is not JSON is reported as broken', () => {
  assert.deepEqual(open('{ not json'), { why: 'broken' })
})

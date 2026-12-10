// External tools: the command line, the names, both revisions of MCP and the wait for a yes.
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { test } from 'node:test'
import { McpClient } from '../src/main/mcp/client'
import { choose, waitForChoice } from '../src/main/mcp/pending'
import { withoutCalendar } from '../src/shared/calendar'
import { offeredName, quoteForCmd, splitCommand } from '../src/shared/mcp'

const FAKE = join(import.meta.dirname, 'fakeMcpServer.mjs')

test('a command line is split like a person reads it', () => {
  assert.deepEqual(splitCommand(`npx -y pkg "/Users/me/My notes" --x='a b'`), [
    'npx',
    '-y',
    'pkg',
    '/Users/me/My notes',
    '--x=a b'
  ])
  assert.deepEqual(splitCommand('   '), [])
})

test('names offered to the model are safe and short', () => {
  assert.equal(offeredName(0, 'notes.search'), 'mcp_1_notes_search')
  assert.equal(offeredName(1, 'x'.repeat(100)).length, 64)
})

for (const [revision, args] of [
  ['new', [FAKE]],
  ['old', [FAKE, 'old']]
] as const) {
  test(`a program of the ${revision} revision lists and runs its function`, async () => {
    const client = new McpClient(process.execPath, [...args])
    try {
      await client.connect()
      assert.deepEqual(
        (await client.listTools()).map((tool) => tool.name),
        ['cerca_note']
      )
      const result = await client.callTool('cerca_note', { testo: 'caldaia' })
      assert.match(result.text, /caldaia si controlla/)
      assert.equal(result.failed, false)
    } finally {
      client.close()
    }
  })
}

test('a program that does not exist is an error, not a wait', async () => {
  const client = new McpClient('fioca-no-such-program', [])
  await assert.rejects(client.connect())
})

test('the card is answered once; Stop ends the wait; anything else is no', async () => {
  const stop = new AbortController()
  const first = waitForChoice('a', stop.signal)
  choose('a', 'always')
  choose('a', 'no')
  assert.equal(await first, 'always')
  const second = waitForChoice('b', stop.signal)
  choose('b', 'yes please')
  assert.equal(await second, 'no')
  const third = waitForChoice('c', stop.signal)
  stop.abort()
  assert.equal(await third, null)
})

test('what a program returned does not go to an online model', () => {
  const turns = [{ role: 'tool', tool_name: 'mcp_1_cerca_note', content: 'segreto' }]
  assert.equal(withoutCalendar(turns, true, 'non inviato')[0].content, 'non inviato')
  assert.equal(withoutCalendar(turns, false, 'non inviato')[0].content, 'segreto')
})

test('on Windows only what needs it is quoted, and a final backslash does not swallow the quote', () => {
  assert.equal(quoteForCmd('npx'), 'npx')
  assert.equal(quoteForCmd('C:\\My notes\\'), '"C:\\My notes\\\\"')
  assert.equal(quoteForCmd('a&b'), '"a&b"')
})

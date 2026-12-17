import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readMcpConfig } from '../src/shared/mcpImport'

test('reads the local programs of a Claude Desktop file and leaves out the ones that need keys or are remote', () => {
  const text = JSON.stringify({
    mcpServers: {
      files: { command: 'npx', args: ['-y', '@x/files', '/Users/me/My notes'] },
      github: { command: 'npx', args: ['-y', '@x/gh'], env: { TOKEN: 'secret' } },
      remote: { url: 'https://example.com/mcp' },
      broken: 3,
      noenv: { command: 'uvx', args: ['tool', 7], env: {} }
    }
  })
  assert.deepEqual(readMcpConfig(text), {
    found: [
      { name: 'files', command: 'npx', args: ['-y', '@x/files', '/Users/me/My notes'] },
      { name: 'noenv', command: 'uvx', args: ['tool'] }
    ],
    skipped: [
      { name: 'github', reason: 'env' },
      { name: 'remote', reason: 'remote' }
    ]
  })
})

test('gives nothing for text that is not a configuration file', () => {
  for (const text of ['', 'not json', '[]', '{"mcpServers":[]}', '{"other":1}'])
    assert.deepEqual(readMcpConfig(text), { found: [], skipped: [] })
})

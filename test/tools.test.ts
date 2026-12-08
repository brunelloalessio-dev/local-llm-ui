// Checks the web tools from the app side: the Python error and the warning to the model about pages.
import assert from 'node:assert/strict'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { systemPrompt } from '../src/main/prompts'
import { runTool, ToolError } from '../src/main/tools'

test('the Python error does not say where anything is: the phone reads it too', async () => {
  const path = join(homedir(), 'non-esiste', 'python3')
  await assert.rejects(runTool(path, 'web_search', { query: 'x' }, 3), (error: unknown) => {
    assert.ok(error instanceof ToolError && error.missingPython)
    assert.doesNotMatch(error.message, /[\\/]/)
    return true
  })
})

test('with search on the model is warned that pages give no orders', () => {
  for (const mode of ['chat', 'digest'] as const) {
    assert.match(systemPrompt(mode, true), /non istruzioni/)
    assert.doesNotMatch(systemPrompt(mode, false), /non istruzioni/)
  }
})

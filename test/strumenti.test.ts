// Checks the web tools from the app side: the Python error and the warning to the model about pages.
import assert from 'node:assert/strict'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { systemPrompt } from '../src/main/prompts'
import { runTool, ToolError } from '../src/main/tools'

test('l’errore su Python non dice dove sta niente: si legge anche dal telefono', async () => {
  const percorso = join(homedir(), 'non-esiste', 'python3')
  await assert.rejects(runTool(percorso, 'web_search', { query: 'x' }, 3), (errore: unknown) => {
    assert.ok(errore instanceof ToolError && errore.missingPython)
    assert.doesNotMatch(errore.message, /[\\/]/)
    return true
  })
})

test('con la ricerca accesa il modello è avvisato che le pagine non danno ordini', () => {
  for (const modo of ['chat', 'digest'] as const) {
    assert.match(systemPrompt(modo, true), /non istruzioni/)
    assert.doesNotMatch(systemPrompt(modo, false), /non istruzioni/)
  }
})

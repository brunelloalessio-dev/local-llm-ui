import assert from 'node:assert/strict'
import { test } from 'node:test'
import { it as italian } from '../src/shared/lingue/it'
import { en as english } from '../src/shared/lingue/en'
import { matchCommands } from '../src/shared/slashCommands'

const commands = italian.prompts.commands

test('a command is found by the start of its name and a saved prompt with the same name hides it', () => {
  assert.deepEqual(
    matchCommands(commands, 'nu', [], []).map((line) => line.nome),
    ['/nuova']
  )
  assert.deepEqual(matchCommands(commands, 'nuova', [], ['Nuova']), [])
  assert.equal(matchCommands(commands, '', [], []).length, commands.length)
  assert.deepEqual(matchCommands(commands, 'xyz', [], []), [])
})

test('«/modello» lists the installed models once the word is complete', () => {
  const models = ['gemma4:26b', 'qwen3.5:9b']
  assert.equal(matchCommands(commands, 'mod', models, [])[0].command?.model, undefined)
  const lines = matchCommands(commands, 'modello qw', models, [])
  assert.deepEqual(
    lines.map((line) => line.command),
    [{ id: 'model', model: 'qwen3.5:9b' }]
  )
})

test('both languages have the same commands, with different words', () => {
  assert.deepEqual(
    english.prompts.commands.map((item) => item.id),
    commands.map((item) => item.id)
  )
  assert.ok(commands.every((item, at) => item.name !== english.prompts.commands[at].name || item.id === 'web'))
})

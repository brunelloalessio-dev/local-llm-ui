// Checks «Esegui» for JavaScript: what a script prints, its errors, and that it can reach nothing outside
// the engine — no network, no files, no programs — and stops on time.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runJavaScript } from '../src/main/javascriptRun'
import { codeFromArgs } from '../src/shared/codeRun'

test('prints what console.log writes, values included', async () => {
  const result = await runJavaScript('console.log(2 ** 10); console.log("a", [1, 2], { b: true })', 5000)
  assert.equal(result.output, '1024\na [1,2] {"b":true}')
  assert.equal(result.error, '')
  assert.equal(result.exitCode, 0)
  assert.equal(result.timedOut, false)
})

test('a thrown error goes to the errors, with exit code 1', async () => {
  const result = await runJavaScript('console.log("prima"); null.x', 5000)
  assert.equal(result.output, 'prima')
  assert.match(result.error, /TypeError/)
  assert.equal(result.exitCode, 1)
})

test('promises finish before the result is read', async () => {
  const result = await runJavaScript('Promise.resolve(6 * 7).then((n) => console.log(n))', 5000)
  assert.equal(result.output, '42')
})

test('an endless loop stops at the time limit', async () => {
  const result = await runJavaScript('while (true) {}', 300)
  assert.equal(result.timedOut, true)
  assert.equal(result.exitCode, null)
  assert.ok(result.ms < 3000)
})

test('nothing outside the engine can be reached', async () => {
  const probes = [
    'typeof fetch',
    'typeof require',
    'typeof process',
    'typeof XMLHttpRequest',
    'typeof WebSocket',
    'typeof globalThis.std',
    'typeof globalThis.os'
  ]
  const result = await runJavaScript(`console.log([${probes.join(', ')}].join(','))`, 5000)
  assert.equal(result.output, probes.map(() => 'undefined').join(','))
  const imported = await runJavaScript('import("fs").then(() => console.log("aperto"))', 5000)
  assert.notEqual(imported.output, 'aperto')
})

test('a script that eats memory stops with an error, not the computer', async () => {
  // Typed arrays fill the memory in a moment; long strings took nine seconds.
  const result = await runJavaScript('const a = []; while (true) a.push(new Uint8Array(1e7).fill(1))', 10_000)
  assert.equal(result.exitCode === 1 || result.timedOut, true)
})

test('the model says the language; Python when it does not', () => {
  assert.deepEqual(codeFromArgs({ codice: 'console.log(1)', linguaggio: 'javascript' }), {
    code: 'console.log(1)',
    language: 'javascript'
  })
  assert.deepEqual(codeFromArgs({ codice: 'print(1)' }), { code: 'print(1)' })
  assert.deepEqual(codeFromArgs({ codice: 'print(1)', linguaggio: 'cobol' }), { code: 'print(1)' })
})

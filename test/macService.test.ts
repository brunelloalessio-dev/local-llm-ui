import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { ASK_TEXT_MAX } from '../src/shared/limits'
import { serviceInfoPlist, serviceScript, serviceWorkflowPlist } from '../src/shared/macService'

// These two run the script through /bin/sh, which Windows does not have; the service is Mac-only anyway.
test(
  'the script opens fioca://chiedi with the text encoded byte by byte',
  { skip: process.platform === 'win32' },
  () => {
    const script = serviceScript()
    assert.match(script, /^open "fioca:\/\/chiedi\?testo=\$\(head -c /)
    // Runs the encoder alone, on a text with a space, an accent and a symbol.
    const encoder = script.slice(script.indexOf('perl'), script.lastIndexOf(')'))
    const out = execFileSync('/bin/sh', ['-c', encoder], { input: 'a è&' }).toString()
    assert.equal(out, 'a%20%C3%A8%26')
  }
)

test('the property lists are well formed and carry the script', () => {
  for (const text of [serviceInfoPlist(), serviceWorkflowPlist()]) {
    assert.match(text, /^<\?xml/)
    assert.equal(text.match(/<dict>/g)?.length, text.match(/<\/dict>/g)?.length)
  }
  assert.match(serviceWorkflowPlist(), /Run Shell Script/)
  assert.match(serviceInfoPlist(), /Chiedi a Fioca/)
})

test(
  'a very long selection is cut so the address stays within what Fioca accepts',
  { skip: process.platform === 'win32' },
  () => {
    const script = serviceScript().replace(/^open /, 'echo ')
    const out = execFileSync('/bin/sh', ['-c', script], { input: 'è'.repeat(30_000), maxBuffer: 10_000_000 }).toString()
    assert.ok(out.length <= ASK_TEXT_MAX * 3 + 200, String(out.length))
    assert.ok(out.length > 1000)
  }
)

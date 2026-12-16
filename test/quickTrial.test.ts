// Checks the quick tool trial of «Try» in the Settings against a fake Ollama (`main/modelTrial.ts`).
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { after, before, test } from 'node:test'
import { quickTrial } from '../src/main/modelTrial'
import { loadStore, updateSettings } from '../src/main/store'

// A model that never calls a tool, and refuses the request that has «timer» in it.
const fake = createServer((req, res) => {
  let body = ''
  req.on('data', (chunk) => (body += chunk))
  req.on('end', () => {
    const asked = JSON.stringify(JSON.parse(body).messages.at(-1))
    if (asked.includes('timer')) {
      res.statusCode = 500
      res.end('{"error":"invalid arguments in call to tool"}')
      return
    }
    res.end(JSON.stringify({ message: { content: 'Ecco.' }, done: true }))
  })
})

before(async () => {
  await new Promise<void>((ready) => fake.listen(0, '127.0.0.1', ready))
  loadStore()
  updateSettings({ ollamaUrl: `http://127.0.0.1:${(fake.address() as AddressInfo).port}` })
})
after(() => void fake.close())

test('the quick trial asks its twelve questions and counts a refused request as a miss', async () => {
  const result = await quickTrial('finto')
  assert.equal(result.total, 12)
  // Only the poem and the mail are right without a tool.
  assert.equal(result.right, 2)
  assert.equal(result.wrong, 10)
  assert.ok(result.seconds >= 0)
})

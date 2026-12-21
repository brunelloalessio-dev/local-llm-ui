// Saving a kept sheet while it is written (`renderer/src/components/sheet/keptSaver.ts`): nothing is lost or left behind.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { keptSaver, type SaveResult } from '../src/renderer/src/components/sheet/keptSaver'

const [A, B, C] = [[['a']], [['b']], [['c']]]
const soon = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms))

/** A computer that answers when told to. */
function computer() {
  const sent: { grid: string[][]; answer: (result: SaveResult) => void; fail: () => void }[] = []
  const problems: boolean[] = []
  const saver = keptSaver(
    A,
    (grid) =>
      new Promise((resolve, reject) => sent.push({ grid, answer: resolve, fail: () => reject(new Error('off')) })),
    { onProblem: (on) => problems.push(on), pause: 5, retry: 5 }
  )
  return { sent, problems, saver }
}

test('a change taken back while the first is on its way is sent too', async () => {
  const { sent, saver } = computer()
  saver.change(B)
  await soon(15)
  assert.deepEqual(sent[0].grid, B)
  saver.change(A)
  await soon(15)
  // One at a time: the order on the computer is the order they were written in.
  assert.equal(sent.length, 1)
  sent[0].answer({ ok: true })
  await soon(15)
  assert.deepEqual(sent[1].grid, A)
})

test('closing sends what is left at once, and a computer that does not answer is tried again', async () => {
  const { sent, problems, saver } = computer()
  saver.change(B)
  saver.flush()
  assert.deepEqual(sent[0].grid, B)
  sent[0].fail()
  await soon(20)
  assert.deepEqual(sent[1].grid, B)
  assert.deepEqual(problems, [true])
  sent[1].answer({ ok: true })
  await soon(15)
  assert.deepEqual(problems, [true, false])
  assert.equal(sent.length, 2)
})

test('a refusal is said and not repeated, until something changes', async () => {
  const { sent, problems, saver } = computer()
  saver.change(B)
  saver.flush()
  sent[0].answer({ ok: false })
  await soon(20)
  assert.equal(sent.length, 1)
  assert.deepEqual(problems, [true])
  saver.change(C)
  await soon(15)
  assert.deepEqual(sent[1].grid, C)
})

test('the same cells are not sent', async () => {
  const { sent, saver } = computer()
  saver.change(A)
  saver.flush()
  await soon(15)
  assert.equal(sent.length, 0)
})

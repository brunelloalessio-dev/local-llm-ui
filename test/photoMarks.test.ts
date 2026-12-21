// The marks drawn on a photo before it is sent (`shared/photoMarks.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bigEnough, markPath, markWidth, type PhotoMark } from '../src/shared/photoMarks'

const mark = (tool: PhotoMark['tool'], to: [number, number], from: [number, number] = [100, 100]): PhotoMark => ({
  tool,
  from: { x: from[0], y: from[1] },
  to: { x: to[0], y: to[1] }
})
/** The numbers of a path, to look at its corners. */
const numbers = (path: string) => (path.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number)

test('a circle and a cover fill the box between the two points, whichever way they were dragged', () => {
  assert.equal(markPath(mark('cover', [300, 200]), 4), 'M100 100H300V200H100Z')
  assert.equal(markPath(mark('cover', [100, 100], [300, 200]), 4), 'M100 100H300V200H100Z')
  assert.equal(markPath(mark('circle', [300, 200]), 4), 'M100 150A100 50 0 1 0 300 150A100 50 0 1 0 100 150Z')
  assert.equal(markPath(mark('circle', [100, 100], [300, 200]), 4), markPath(mark('circle', [300, 200]), 4))
})

test('an arrow points where the finger was lifted, with a head that never outgrows it', () => {
  const [x1, y1, x2, y2, ...head] = numbers(markPath(mark('arrow', [300, 100]), 4))
  assert.deepEqual([x1, y1, x2, y2], [100, 100, 300, 100])
  const [hx1, hy1, tx, ty, hx2, hy2] = head
  assert.deepEqual([tx, ty], [300, 100])
  // The two sides of the head are behind the point, one on each side of the line.
  assert.ok(hx1 < 300 && hx2 < 300 && Math.abs(hy1 - 100 + (hy2 - 100)) < 0.2 && hy1 !== hy2)
  const small = numbers(markPath(mark('arrow', [112, 100]), 8))
  assert.ok(small[4] >= 100)
})

test('a tap leaves nothing, and lines are as thick as the photo is big', () => {
  assert.equal(bigEnough(mark('circle', [102, 101]), 1024), false)
  assert.equal(bigEnough(mark('cover', [140, 100]), 1024), false)
  assert.equal(bigEnough(mark('arrow', [140, 100]), 1024), true)
  assert.equal(bigEnough(mark('circle', [140, 130]), 1024), true)
  assert.ok(markWidth(1600) > markWidth(800))
  assert.ok(markWidth(100) >= 3)
})

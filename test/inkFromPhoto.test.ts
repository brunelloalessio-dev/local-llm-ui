// The signature taken out of a photo of paper (`shared/inkFromPhoto.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inkFromPhoto } from '../src/shared/inkFromPhoto'

/** A photo of paper with a shadow that grows to the right, and a dark blue line across the middle. */
function paper(width: number, height: number, line = true): Uint8ClampedArray {
  const pixels = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1) {
      const light = 235 - (120 * x) / width
      const ink = line && x >= 60 && x < 140 && y >= 48 && y < 52
      pixels.set(
        ink ? [light * 0.2, light * 0.25, light * 0.5, 255] : [light, light, light * 0.95, 255],
        (y * width + x) * 4
      )
    }
  return pixels
}

test('keeps the ink and lets the paper go, even under a shadow', () => {
  const ink = inkFromPhoto(paper(200, 100), 200, 100)
  assert.ok(ink)
  // Cut around the line, with a small edge.
  assert.ok(ink.width >= 80 && ink.width <= 100, `width ${ink.width}`)
  assert.ok(ink.height >= 4 && ink.height <= 20, `height ${ink.height}`)
  const alpha = (x: number, y: number) => ink.pixels[(y * ink.width + x) * 4 + 3]
  assert.equal(alpha(0, 0), 0)
  assert.ok(alpha(ink.width >> 1, ink.height >> 1) > 200)
})

test('a photo with no ink gives nothing', () => {
  assert.equal(inkFromPhoto(paper(200, 100, false), 200, 100), null)
})

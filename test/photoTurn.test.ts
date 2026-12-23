import assert from 'node:assert/strict'
import { test } from 'node:test'
import { jpegOrientation, uprightPixels } from '../src/shared/photoTurn'

/** The start of a JPEG with an orientation in its notes, in one byte order or the other. */
function jpeg(orientation: number, little = false): Uint8Array {
  const tiff = Buffer.alloc(26)
  const two = (value: number, at: number) => (little ? tiff.writeUInt16LE(value, at) : tiff.writeUInt16BE(value, at))
  const four = (value: number, at: number) => (little ? tiff.writeUInt32LE(value, at) : tiff.writeUInt32BE(value, at))
  tiff.write(little ? 'II' : 'MM', 0)
  two(42, 2)
  four(8, 4)
  two(1, 8)
  two(0x0112, 10)
  two(3, 12)
  four(1, 14)
  two(orientation, 18)
  const notes = Buffer.concat([Buffer.from('Exif\0\0'), tiff])
  const length = Buffer.alloc(2)
  length.writeUInt16BE(notes.length + 2)
  const plain = Buffer.from([0xff, 0xe0, 0, 4, 1, 2])
  return Buffer.concat([
    Buffer.from([0xff, 0xd8]),
    plain,
    Buffer.from([0xff, 0xe1]),
    length,
    notes,
    Buffer.from([0xff, 0xda])
  ])
}

test('how the phone was held is read in both byte orders, and a damaged file stays as it is', () => {
  assert.equal(jpegOrientation(jpeg(6)), 6)
  assert.equal(jpegOrientation(jpeg(8, true)), 8)
  assert.equal(jpegOrientation(jpeg(77)), 1)
  assert.equal(jpegOrientation(jpeg(6).slice(0, 24)), 1)
  assert.equal(jpegOrientation(new Uint8Array()), 1)
  assert.equal(jpegOrientation(new Uint8Array([0xff, 0xd8, 0xff, 0xda])), 1)
})

/** Letters as pixels, a row a word. */
const picture = (...rows: string[]) => ({
  data: new Uint8Array(new Uint32Array([...rows.join('')].map((letter) => letter.charCodeAt(0))).buffer),
  width: rows[0].length,
  height: rows.length
})
/** The rows back from the pixels. */
const rowsOf = ({ data, width }: { data: Uint8Array; width: number }) =>
  String.fromCharCode(...new Uint32Array(data.slice().buffer)).match(new RegExp(`.{${width}}`, 'g'))

test('the eight ways a picture can lie are all put upright', () => {
  // Upright it reads AB, CD, EF: each line is how the file holds it.
  const held: [number, string[]][] = [
    [1, ['AB', 'CD', 'EF']],
    [2, ['BA', 'DC', 'FE']],
    [3, ['FE', 'DC', 'BA']],
    [4, ['EF', 'CD', 'AB']],
    [5, ['ACE', 'BDF']],
    [6, ['BDF', 'ACE']],
    [7, ['FDB', 'ECA']],
    [8, ['ECA', 'FDB']]
  ]
  for (const [orientation, rows] of held)
    assert.deepEqual(rowsOf(uprightPixels(picture(...rows), orientation)), ['AB', 'CD', 'EF'], String(orientation))
})

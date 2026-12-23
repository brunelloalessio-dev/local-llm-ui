// A phone does not turn the picture it takes: it writes beside it how it was held. A program that shows only the pixels,
// or a model, would see it lying down. Logic only.

/**
 * How the phone was held, from the notes (EXIF) of a JPEG.
 *
 * @param bytes the file
 * @returns the number of the standard, from 1 (as it is) to 8; 1 when the notes are missing or damaged
 */
export function jpegOrientation(bytes: Uint8Array): number {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  try {
    let at = 2
    // The parts before the picture: each has its mark and its length.
    while (view.getUint8(at) === 0xff && view.getUint8(at + 1) !== 0xda) {
      if (view.getUint8(at + 1) === 0xe1 && view.getUint32(at + 4) === 0x45786966) return fromTiff(view, at + 10)
      at += 2 + view.getUint16(at + 2)
    }
  } catch {
    /* cut or damaged: the picture stays as it is */
  }
  return 1
}

/**
 * Reads the orientation from the table inside the notes.
 *
 * @param view the file
 * @param start where the table begins
 * @returns the number, 1 when it is not there
 */
function fromTiff(view: DataView, start: number): number {
  const little = view.getUint16(start) === 0x4949
  const table = start + view.getUint32(start + 4, little)
  const rows = view.getUint16(table, little)
  for (let row = 0; row < rows; row++) {
    const at = table + 2 + row * 12
    if (view.getUint16(at, little) !== 0x0112) continue
    const value = view.getUint16(at + 8, little)
    return value >= 1 && value <= 8 ? value : 1
  }
  return 1
}

/**
 * How big a picture says it is, without opening it.
 *
 * @param bytes a JPEG or a PNG
 * @returns its sides in pixels, or null when the file does not say
 */
export function photoSize(bytes: Uint8Array): { width: number; height: number } | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  try {
    if (view.getUint32(0) === 0x89504e47) return { width: view.getUint32(16), height: view.getUint32(20) }
    let at = 2
    while (view.getUint8(at) === 0xff) {
      const mark = view.getUint8(at + 1)
      // The parts from C0 to CF hold the size, but for the three that are tables.
      if (mark >= 0xc0 && mark <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(mark))
        return { width: view.getUint16(at + 7), height: view.getUint16(at + 5) }
      at += 2 + view.getUint16(at + 2)
    }
  } catch {
    /* cut or damaged */
  }
  return null
}

/** A picture as pixels of four bytes, row after row. */
export type Pixels = { data: Uint8Array; width: number; height: number }

/**
 * Puts a picture upright.
 *
 * @param picture the pixels as they are in the file
 * @param orientation the number from `jpegOrientation`
 * @returns the pixels as the person saw them; the same picture for 1
 * @example uprightPixels({ data, width: 4, height: 3 }, 6) // 3 wide, 4 high, turned clockwise
 */
export function uprightPixels(picture: Pixels, orientation: number): Pixels {
  if (orientation <= 1 || orientation > 8) return picture
  const { width, height } = picture
  const from = new Uint32Array(picture.data.slice().buffer)
  const onItsSide = orientation >= 5
  const to = new Uint32Array(from.length)
  const [wide, high] = onItsSide ? [height, width] : [width, height]
  // Which side of the file is the top and which the left, as the standard numbers them.
  const fromRight = [2, 3, 7, 8].includes(orientation)
  const fromBottom = [3, 4, 6, 7].includes(orientation)
  for (let y = 0; y < high; y++)
    for (let x = 0; x < wide; x++) {
      const [column, row] = onItsSide ? [y, x] : [x, y]
      const sourceX = fromRight ? width - 1 - column : column
      const sourceY = fromBottom ? height - 1 - row : row
      to[y * wide + x] = from[sourceY * width + sourceX]
    }
  return { data: new Uint8Array(to.buffer), width: wide, height: high }
}

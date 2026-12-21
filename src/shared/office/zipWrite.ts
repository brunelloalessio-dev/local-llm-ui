/**
 * Writes the zip of an Office file (.docx, .xlsx, .pptx), without compression (`stored`). Logic only.
 */

/** The table of CRC-32 values the zip format wants. */
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})

/** CRC-32 of some bytes, unsigned. */
export function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff
  for (const byte of bytes) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

/** Writes a 2 or 4 byte little-endian number into a header. */
function put(view: DataView, at: number, value: number, size: 2 | 4): void {
  if (size === 4) view.setUint32(at, value, true)
  else view.setUint16(at, value, true)
}

/**
 * A zip file with the files stored as they are, which is all an Office file needs.
 *
 * @param files - name of each file and what is in it: text, or bytes for a picture
 * @returns the bytes of the zip
 */
export function zipOf(files: [string, string | Uint8Array][]): Uint8Array {
  const encoder = new TextEncoder()
  const parts: Uint8Array[] = []
  const central: Uint8Array[] = []
  let offset = 0
  for (const [name, text] of files) {
    const nameBytes = encoder.encode(name)
    const data = text instanceof Uint8Array ? text : encoder.encode(text)
    const crc = crc32(data)
    const local = new DataView(new ArrayBuffer(30))
    // Signature, version 20, flag 0x0800 (UTF-8 names), method 0 (stored), 1980-01-01 as time and date.
    for (const [at, value, size] of [
      [0, 0x04034b50, 4],
      [4, 20, 2],
      [6, 0x0800, 2],
      [12, 0x21, 2],
      [14, crc, 4],
      [18, data.length, 4],
      [22, data.length, 4],
      [26, nameBytes.length, 2]
    ] as const)
      put(local, at, value, size)
    const entry = new DataView(new ArrayBuffer(46))
    for (const [at, value, size] of [
      [0, 0x02014b50, 4],
      [4, 20, 2],
      [6, 20, 2],
      [8, 0x0800, 2],
      [14, 0x21, 2],
      [16, crc, 4],
      [20, data.length, 4],
      [24, data.length, 4],
      [28, nameBytes.length, 2],
      [42, offset, 4]
    ] as const)
      put(entry, at, value, size)
    parts.push(new Uint8Array(local.buffer), nameBytes, data)
    central.push(new Uint8Array(entry.buffer), nameBytes)
    offset += 30 + nameBytes.length + data.length
  }
  const centralSize = central.reduce((total, part) => total + part.length, 0)
  const end = new DataView(new ArrayBuffer(22))
  end.setUint32(0, 0x06054b50, true)
  end.setUint16(8, files.length, true)
  end.setUint16(10, files.length, true)
  end.setUint32(12, centralSize, true)
  end.setUint32(16, offset, true)
  const all = [...parts, ...central, new Uint8Array(end.buffer)]
  const bytes = new Uint8Array(all.reduce((total, part) => total + part.length, 0))
  let at = 0
  for (const part of all) {
    bytes.set(part, at)
    at += part.length
  }
  return bytes
}

// Writes a voice note like those of WhatsApp (Opus sound in an Ogg file): macOS reads them but cannot write one.
// The sound comes from `afconvert -f caff -d opus@48000 -c 1`, which keeps the same packets in another box.

/** The checksum table of Ogg pages. */
const TABLE = Array.from({ length: 256 }, (_, index) => {
  let value = (index << 24) >>> 0
  for (let bit = 0; bit < 8; bit += 1)
    value = ((value & 0x80000000 ? (value << 1) ^ 0x04c11db7 : value << 1) >>> 0) >>> 0
  return value
})

/**
 * One page of an Ogg file.
 *
 * @param flags 2 for the first page, 4 for the last, 0 for the others
 * @param granule how many samples have been told so far, at 48 kHz
 * @param order the number of the page
 * @param packets the packets inside
 * @returns the bytes, with their checksum
 */
function page(flags: number, granule: number, order: number, packets: Buffer[]): Buffer {
  const sizes = packets.flatMap(({ length }) => [...Array(Math.floor(length / 255)).fill(255), length % 255])
  const head = Buffer.alloc(27)
  head.write('OggS', 0)
  head[5] = flags
  head.writeBigInt64LE(BigInt(granule), 6)
  head.writeUInt32LE(0xf10ca, 14)
  head.writeUInt32LE(order, 18)
  head[26] = sizes.length
  const whole = Buffer.concat([head, Buffer.from(sizes), ...packets])
  let check = 0
  for (const byte of whole) check = (((check << 8) >>> 0) ^ TABLE[((check >>> 24) & 255) ^ byte]) >>> 0
  whole.writeUInt32LE(check, 22)
  return whole
}

/**
 * Moves the Opus packets of a CAF file into an Ogg file.
 *
 * @param caf the file `afconvert` wrote: Opus, one channel, 48 kHz
 * @returns the bytes of a `.opus` file
 */
export function oggFromCaf(caf: Buffer): Buffer {
  const chunks: Record<string, Buffer> = {}
  for (let at = 8; at < caf.length;) {
    const size = Number(caf.readBigInt64BE(at + 4))
    const end = size < 0 ? caf.length : at + 12 + size
    chunks[caf.toString('latin1', at, at + 4)] = caf.subarray(at + 12, end)
    at = end
  }
  const samples = chunks.desc.readUInt32BE(20)
  const count = Number(chunks.pakt.readBigInt64BE(0))
  const packets: Buffer[] = []
  let at = 24
  let from = 4
  while (packets.length < count) {
    let size = 0
    let byte: number
    do {
      byte = chunks.pakt[at++]
      size = size * 128 + (byte & 127)
    } while (byte & 128)
    packets.push(chunks.data.subarray(from, (from += size)))
  }
  const opening = Buffer.from('OpusHead\x01\x01\x38\x01\x80\x3e\x00\x00\x00\x00\x00', 'latin1')
  const tags = Buffer.from('OpusTags\x08\x00\x00\x00WhatsApp\x00\x00\x00\x00', 'latin1')
  const pages = [page(2, 0, 0, [opening]), page(0, 0, 1, [tags])]
  for (let first = 0; first < count; first += 40) {
    const group = packets.slice(first, first + 40)
    const last = first + 40 >= count
    pages.push(page(last ? 4 : 0, (first + group.length) * samples, pages.length, group))
  }
  return Buffer.concat(pages)
}

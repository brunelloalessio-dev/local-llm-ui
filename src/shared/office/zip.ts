/** Largest unpacked entry accepted: a small file can unpack into gigabytes. */
const ENTRY_MAX = 60 * 1024 * 1024

/** One file inside a zip, as listed in its central directory. */
type Entry = { method: number; size: number; offset: number }

/**
 * The files listed by a zip. Office documents are zips of XML files.
 *
 * @param bytes The whole zip.
 * @returns Name of each file and where it is.
 * @throws If it is not a zip, for example a document protected by a password.
 */
function listEntries(bytes: Uint8Array): Map<string, Entry> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  // The end record is last, followed only by a comment of at most 65535 bytes.
  let end = bytes.length - 22
  while (end >= 0 && end > bytes.length - 22 - 65536 && view.getUint32(end, true) !== 0x06054b50) end -= 1
  if (end < 0 || view.getUint32(end, true) !== 0x06054b50) throw new Error('Not a zip')
  const entries = new Map<string, Entry>()
  let at = view.getUint32(end + 16, true)
  for (let left = view.getUint16(end + 10, true); left > 0; left -= 1) {
    if (view.getUint32(at, true) !== 0x02014b50) throw new Error('Broken zip')
    const nameLength = view.getUint16(at + 28, true)
    const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLength))
    entries.set(name, {
      method: view.getUint16(at + 10, true),
      size: view.getUint32(at + 20, true),
      offset: view.getUint32(at + 42, true)
    })
    at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true)
  }
  return entries
}

/**
 * Unpacks deflated data with what browsers and Node already have, stopping at `ENTRY_MAX`.
 *
 * @param data The compressed bytes.
 * @returns The bytes.
 * @throws If the data is broken or unpacks into too much.
 */
async function inflate(data: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([new Uint8Array(data)]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
  const reader = stream.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    total += value.length
    if (total > ENTRY_MAX) {
      await reader.cancel()
      throw new Error('Entry too large')
    }
    chunks.push(value)
  }
  const out = new Uint8Array(total)
  let at = 0
  for (const chunk of chunks) {
    out.set(chunk, at)
    at += chunk.length
  }
  return out
}

/**
 * Reads the text of a file inside a zip, empty when missing; `names` lists every file it holds, `bytes` gives one as it is.
 */
export type ZipReader = ((name: string) => Promise<string>) & {
  names: string[]
  bytes: (name: string) => Promise<Uint8Array>
}

/**
 * Opens a zip to read its text files one at a time.
 *
 * @param bytes The whole zip.
 * @returns A function giving the text of a file, or an empty string if it is not there, with the list of names.
 * @throws If it is not a zip.
 * @example const read = openZip(bytes); await read('word/document.xml')
 */
export function openZip(bytes: Uint8Array): ZipReader {
  const entries = listEntries(bytes)
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  /** One file of the zip, unpacked. */
  const unpack = async (name: string): Promise<Uint8Array> => {
    const entry = entries.get(name)
    if (!entry) return new Uint8Array()
    // The local header has its own name and extra lengths, which may differ from the directory.
    const start = entry.offset + 30 + view.getUint16(entry.offset + 26, true) + view.getUint16(entry.offset + 28, true)
    const data = bytes.subarray(start, start + entry.size)
    if (entry.method === 8) return inflate(data)
    if (entry.method === 0 && data.length <= ENTRY_MAX) return data
    throw new Error('Unsupported zip entry')
  }
  const read = async (name: string): Promise<string> => new TextDecoder().decode(await unpack(name))
  return Object.assign(read, { names: [...entries.keys()], bytes: unpack })
}

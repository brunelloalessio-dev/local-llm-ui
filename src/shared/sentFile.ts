// What a file sent from the share sheet of a phone is. A shortcut sends the bytes alone, without a name and with a type
// that may be missing: the bytes themselves say it. Logic only.

/** What can be done with a file: look at it, listen to it, read it. */
export type SentKind =
  | { kind: 'photo'; type: 'image/jpeg' | 'image/png' }
  /** A photo of the iPhone in the format of Apple, to be turned into a JPEG first. */
  | { kind: 'heic' }
  | { kind: 'audio'; extension: string }
  | { kind: 'document'; extension: string }

/** The brands of the ISO files (`ftyp`) that hold a photo. */
const PHOTO_BRANDS = ['heic', 'heix', 'heim', 'heis', 'hevc', 'mif1', 'msf1']

/** The brands that may hold only a sound. */
const SOUND_BRANDS = ['M4A ', 'M4B ', 'mp41', 'mp42', 'isom', 'iso2', 'iso4', 'iso5', 'iso6', 'dash']

/** The folder inside a zip that says which document it is. */
const OFFICE_PARTS: [string, string][] = [
  ['word/', 'docx'],
  ['xl/', 'xlsx'],
  ['META-INF/container.xml', 'epub']
]

/** How many bytes at each end of a zip are looked at for its names. */
const ZIP_ENDS = 64 * 1024

/** Some bytes as letters, one for one. */
const letters = (bytes: Uint8Array, from: number, to: number): string => {
  let text = ''
  for (const byte of bytes.subarray(from, to)) text += String.fromCharCode(byte)
  return text
}

/**
 * Whether an ISO file has a track with pictures: its handler (`hdlr`) says `vide`.
 *
 * @param bytes the file
 * @returns true for a video
 */
function hasPictures(bytes: Uint8Array): boolean {
  // The table of the tracks can be at the start or at the end, whatever its size: all of it is looked at.
  for (let at = bytes.indexOf(0x68); at >= 0; at = bytes.indexOf(0x68, at + 1))
    if (letters(bytes, at, at + 4) === 'hdlr' && letters(bytes, at + 12, at + 16) === 'vide') return true
  return false
}

/**
 * Whether some bytes are written text: UTF-8 with no control characters but tabs and new lines.
 *
 * @param bytes the file
 * @returns true for a text, false for an empty file
 */
function isText(bytes: Uint8Array): boolean {
  if (!bytes.length) return false
  try {
    // ! `stream`: the cut may fall in the middle of a letter, which is no mistake.
    const start = new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, ZIP_ENDS), { stream: true })
    return !/[\u0000-\u0008\u000e-\u001f]/.test(start)
  } catch {
    return false
  }
}

/**
 * Finds out what a file is from its bytes.
 *
 * @param bytes the whole file
 * @returns what it is, or null for something Fioca does not read
 * @example sentKind(new TextEncoder().encode('%PDF-1.7 …')) // { kind: 'document', extension: 'pdf' }
 */
export function sentKind(bytes: Uint8Array): SentKind | null {
  const head = letters(bytes, 0, 12)
  if (head.startsWith('\xff\xd8\xff')) return { kind: 'photo', type: 'image/jpeg' }
  if (head.startsWith('\x89PNG')) return { kind: 'photo', type: 'image/png' }
  if (head.startsWith('%PDF')) return { kind: 'document', extension: 'pdf' }
  if (head.startsWith('OggS')) return { kind: 'audio', extension: 'ogg' }
  if (head.startsWith('RIFF')) return head.endsWith('WAVE') ? { kind: 'audio', extension: 'wav' } : null
  // The version comes next: «caffè» is how a shopping list starts.
  if (head.startsWith('caff\0')) return { kind: 'audio', extension: 'caf' }
  if (head.slice(4, 8) === 'ftyp') {
    if (PHOTO_BRANDS.includes(head.slice(8))) return { kind: 'heic' }
    // A video is not read, even if it has a voice in it. Many recordings have the same brand as a video.
    return SOUND_BRANDS.includes(head.slice(8)) && !hasPictures(bytes) ? { kind: 'audio', extension: 'm4a' } : null
  }
  if (head.startsWith('PK\x03\x04')) {
    const names = letters(bytes, 0, ZIP_ENDS) + letters(bytes, Math.max(0, bytes.length - ZIP_ENDS), bytes.length)
    const found = OFFICE_PARTS.find(([part]) => names.includes(part))
    return found ? { kind: 'document', extension: found[1] } : null
  }
  if (head.startsWith('ID3')) return { kind: 'audio', extension: 'mp3' }
  // The sound frames of MP3 and AAC start with eleven bits on; the next ones tell which. ! FF FE is a text of Windows.
  if (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0) {
    const layer = bytes[1] & 0x06
    return layer === 0 ? { kind: 'audio', extension: 'aac' } : layer === 2 ? { kind: 'audio', extension: 'mp3' } : null
  }
  return isText(bytes) ? { kind: 'document', extension: 'txt' } : null
}

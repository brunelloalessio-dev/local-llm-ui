// A photo as a phone takes it is too big for a chat, lies on its side and, on an iPhone, is in a format models do not
// read. Here it becomes an upright JPEG, as the page does with the photos it attaches.
import { execFile } from 'child_process'
import { nativeImage } from 'electron'
import { mkdtemp, readFile, rm, writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { IMAGE_URL_MAX, PAPER_PHOTO_SIDE, SENT_PHOTO_PIXELS_MAX } from '../shared/limits'
import { jpegOrientation, photoSize, uprightPixels } from '../shared/photoTurn'

/** How long macOS has to convert one photo. */
const CONVERT_TIMEOUT_MS = 30_000

/**
 * Runs `sips`, the tool for pictures every Mac has.
 *
 * @param args what to do
 * @returns what it wrote
 * @throws if it fails or takes too long
 */
const sips = (...args: string[]): Promise<string> =>
  new Promise((resolve, reject) =>
    execFile('/usr/bin/sips', args, { timeout: CONVERT_TIMEOUT_MS }, (error, out) =>
      error ? reject(error) : resolve(out)
    )
  )

/**
 * Turns a photo in the format of Apple into a JPEG.
 *
 * @param bytes the HEIC file
 * @returns the JPEG, or null where the tool is not there (Windows, Linux) or the file is damaged
 */
async function fromHeic(bytes: Uint8Array): Promise<Uint8Array | null> {
  if (process.platform !== 'darwin') return null
  const dir = await mkdtemp(join(tmpdir(), 'fioca-photo-'))
  try {
    const [from, to] = [join(dir, 'photo.heic'), join(dir, 'photo.jpg')]
    await writeFile(from, bytes)
    // ! The size first, which does not open the picture: a small file can say it has a billion points.
    const [width, height] = [...(await sips('-g', 'pixelWidth', '-g', 'pixelHeight', from)).matchAll(/: (\d+)/g)]
      .slice(-2)
      .map((found) => Number(found[1]))
    if (!(width * height <= SENT_PHOTO_PIXELS_MAX)) return null
    await sips('-s', 'format', 'jpeg', from, '--out', to)
    return new Uint8Array(await readFile(to))
  } catch {
    return null
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

/**
 * Makes a photo ready for a chat.
 *
 * @param bytes the photo as it came
 * @param type its type
 * @returns a `data:image/jpeg` URL, or null when it cannot be read
 */
export async function smallPhoto(
  bytes: Uint8Array,
  type: 'image/jpeg' | 'image/png' | 'image/heic'
): Promise<string | null> {
  const plain = type === 'image/heic' ? await fromHeic(bytes) : bytes
  // ! The same for the others.
  const size = plain && photoSize(plain)
  if (!size || size.width * size.height > SENT_PHOTO_PIXELS_MAX) return null
  const whole = nativeImage.createFromBuffer(Buffer.from(plain))
  if (whole.isEmpty()) return null
  // Never enlarged: only photos bigger than the limit are scaled.
  const scale = Math.min(1, PAPER_PHOTO_SIDE / Math.max(size.width, size.height))
  const small = whole.resize({ width: Math.max(1, Math.round(size.width * scale)), quality: 'best' })
  const upright = uprightPixels({ data: small.toBitmap(), ...small.getSize() }, jpegOrientation(plain))
  const { width, height } = upright
  const picture = nativeImage.createFromBitmap(Buffer.from(upright.data), { width, height })
  for (const quality of [85, 65, 45]) {
    const url = `data:image/jpeg;base64,${picture.toJPEG(quality).toString('base64')}`
    if (url.length <= IMAGE_URL_MAX) return url
  }
  return null
}

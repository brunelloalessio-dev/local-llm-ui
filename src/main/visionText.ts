import { ipcMain } from 'electron'
import { execFile } from 'child_process'
import { mkdtemp, rm, writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { OCR_BATCH, OCR_IMAGE_MAX } from '../shared/limits'
import { parseVisionCodes } from '../shared/pagoPa'
import { parseVisionLines, type PaperLine } from '../shared/paperLines'
import { boundedText } from '../shared/validate'
import { parseVisionPages } from '../shared/visionText'
import { nativeHelperPath } from './nativeHelper'

/** The helper reads a page in about a second: this is generous for a batch. */
const HELPER_TIMEOUT_MS = 60_000

/** A JPEG or PNG as a data URL; what the window sends. */
const IMAGE_URL = /^data:image\/(?:jpeg|png);base64,([A-Za-z0-9+/=]+)$/

/**
 * Reads the text in some pictures with Apple's Vision. Nothing leaves the computer.
 *
 * @param images pictures as `data:image/jpeg;base64,…`, up to `OCR_BATCH`
 * @returns one text per picture, or null if the helper is missing (Windows, not built) or fails
 */
export async function readImageText(images: unknown): Promise<string[] | null> {
  const helper = nativeHelperPath('vision-helper')
  if (!helper || !Array.isArray(images) || images.length < 1 || images.length > OCR_BATCH) return null
  const files: Buffer[] = []
  for (const image of images) {
    const found = IMAGE_URL.exec(boundedText(image, OCR_IMAGE_MAX))
    if (!found) return null
    files.push(Buffer.from(found[1], 'base64'))
  }
  return readTextOfFiles(helper, files)
}

/**
 * Reads the text in the photos of a message, given as plain base64 like the model receives them.
 *
 * @param photos pictures in base64, without the `data:` part, up to `OCR_BATCH`
 * @returns one text per picture, or null if the helper is missing or fails
 */
export async function readPhotoText(photos: string[]): Promise<string[] | null> {
  const helper = nativeHelperPath('vision-helper')
  if (!helper || photos.length < 1 || photos.length > OCR_BATCH) return null
  return readTextOfFiles(
    helper,
    photos.map((photo) => Buffer.from(photo, 'base64'))
  )
}

/**
 * Reads the photos of a message line by line, with where each line is on its photo.
 *
 * @param photos pictures in base64, without the `data:` part, up to `OCR_BATCH`
 * @returns the lines of each picture, or null if the helper is missing or fails
 */
export async function readPhotoLines(photos: string[]): Promise<PaperLine[][] | null> {
  const helper = nativeHelperPath('vision-helper')
  if (!helper || photos.length < 1 || photos.length > OCR_BATCH) return null
  const files = photos.map((photo) => Buffer.from(photo, 'base64'))
  return parseVisionLines(await runOnFiles(helper, 'lines', files), files.length)
}

/**
 * Reads the QR codes in the photos of a message.
 *
 * @param photos pictures in base64, without the `data:` part, up to `OCR_BATCH`
 * @returns what each code holds; none if there are none, or the helper is missing (Windows) or fails
 */
export async function readPhotoCodes(photos: string[]): Promise<string[]> {
  const helper = nativeHelperPath('vision-helper')
  if (!helper || photos.length < 1 || photos.length > OCR_BATCH) return []
  const files = photos.map((photo) => Buffer.from(photo, 'base64'))
  return parseVisionCodes(await runOnFiles(helper, 'codes', files))
}

/** The text of some pictures. @returns one per picture, or null */
const readTextOfFiles = async (helper: string, files: Buffer[]): Promise<string[] | null> =>
  parseVisionPages(await runOnFiles(helper, 'text', files), files.length)

/**
 * Hands the pictures to the helper through a temporary folder, removed at the end.
 *
 * @param helper path of `vision-helper`
 * @param command what to do with them
 * @param files the pictures
 * @returns what the helper printed, empty when it failed
 */
async function runOnFiles(helper: string, command: 'text' | 'lines' | 'codes', files: Buffer[]): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'fioca-ocr-'))
  try {
    const paths = files.map((_, index) => join(dir, `${index}.img`))
    await Promise.all(files.map((data, index) => writeFile(paths[index], data)))
    return await new Promise<string>((resolve) =>
      execFile(helper, [command, ...paths], { timeout: HELPER_TIMEOUT_MS, maxBuffer: 4_000_000 }, (error, out) =>
        resolve(error ? '' : out)
      )
    )
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

// Only the window gets the text back this way. Another device may only send the photos of a sheet to a project
// (`projectPhotos.ts`): it adds a document, and never receives what was read.
ipcMain.handle('vision:text', (_event, images: unknown) => readImageText(images))

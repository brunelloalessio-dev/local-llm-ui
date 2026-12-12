// A photo or a scan taken with the iPhone next to the Mac (Continuity Camera), for the message being written.
import { ipcMain } from 'electron'
import { execFile } from 'child_process'
import { mkdtemp, readFile, rm, stat } from 'fs/promises'
import { tmpdir } from 'os'
import { extname, join, sep } from 'path'
import { MAX_PHOTOS } from '../shared/limits'
import { isObject } from '../shared/validate'
import { nativeHelperPath } from './nativeHelper'

/** The person has to pick up the phone: this is generous, and closing the window ends it earlier. */
const HELPER_TIMEOUT_MS = 5 * 60_000
/** A picture or a scan bigger than this is left out. */
const FILE_BYTES_MAX = 25 * 1024 * 1024
const TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.pdf': 'application/pdf'
}

/** One file that came from the iPhone. */
export type ScannedFile = { name: string; type: string; data: Uint8Array }

/**
 * Takes the file paths from the helper's last JSON line.
 *
 * @param stdout everything the helper printed
 * @returns the paths, none when the line is missing or damaged
 */
export function parseScanOutput(stdout: string): string[] {
  for (const line of stdout.split('\n').reverse()) {
    try {
      const message: unknown = JSON.parse(line)
      if (isObject(message) && Array.isArray(message.files))
        return message.files.filter((file): file is string => typeof file === 'string').slice(0, MAX_PHOTOS)
    } catch {
      continue
    }
  }
  return []
}

/** True while the iPhone window is open. */
let waiting = false

/**
 * Opens the small window where the iPhone takes a photo or scans a document, and waits.
 *
 * @returns the files, an empty list when the window was closed, or null when there is no helper (Windows, not built)
 */
export async function scanFromIphone(): Promise<ScannedFile[] | null> {
  const helper = nativeHelperPath('scan-helper')
  // A second click while the window is open must not open a second one.
  if (!helper || waiting) return null
  waiting = true
  const dir = await mkdtemp(join(tmpdir(), 'fioca-scan-'))
  try {
    const stdout = await new Promise<string>((resolve) =>
      execFile(helper, [dir], { timeout: HELPER_TIMEOUT_MS, maxBuffer: 1_000_000 }, (error, out) =>
        resolve(error ? '' : out)
      )
    )
    const files: ScannedFile[] = []
    for (const path of parseScanOutput(stdout)) {
      // Only what the helper wrote in its own folder, and only the kinds the message can carry.
      const type = TYPES[extname(path).toLowerCase()]
      if (!type || !path.startsWith(dir + sep)) continue
      if ((await stat(path)).size > FILE_BYTES_MAX) continue
      const data = await readFile(path)
      files.push({ name: path.slice(dir.length + 1), type, data: new Uint8Array(data) })
    }
    return files
  } finally {
    waiting = false
    await rm(dir, { recursive: true, force: true })
  }
}

// Only the window asks: never in `operations.ts`, so no other device can open the iPhone's camera on this Mac.
ipcMain.handle('scan:iphone', () => scanFromIphone())

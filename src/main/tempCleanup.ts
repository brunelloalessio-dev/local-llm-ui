// «Free space» in Settings › Data: removes what Fioca left in the system's temporary folder.
// ! Only from the computer's window (IPC, not `operations.ts`): no other device may delete on this disk.
import { ipcMain } from 'electron'
import { lstat, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { isFiocaLeftover, TEMP_MIN_AGE_MS, type TempReport } from '../shared/tempCleanup'

/**
 * The size of a file or of everything inside a folder. Links are counted as themselves, never followed.
 *
 * @param path - what to measure
 * @returns bytes; 0 when it cannot be read
 */
async function sizeOf(path: string): Promise<number> {
  try {
    const info = await lstat(path)
    if (!info.isDirectory()) return info.size
    let total = 0
    for (const name of await readdir(path)) total += await sizeOf(join(path, name))
    return total
  } catch {
    return 0
  }
}

/**
 * Finds Fioca's old leftovers in the temporary folder (older than ten minutes).
 *
 * @param now - the current moment
 * @returns their full paths
 */
async function leftovers(now: number): Promise<string[]> {
  const folder = tmpdir()
  const found: string[] = []
  for (const name of await readdir(folder).catch(() => [] as string[])) {
    if (!isFiocaLeftover(name)) continue
    const path = join(folder, name)
    const info = await lstat(path).catch(() => null)
    // ! A folder's own time changes only when an entry is added or removed: a file still growing inside
    // ! must count too, or a running program could lose its folder.
    let touched = info?.mtimeMs ?? now
    if (info?.isDirectory()) {
      for (const child of await readdir(path).catch(() => [] as string[])) {
        touched = Math.max(touched, (await lstat(join(path, child)).catch(() => null))?.mtimeMs ?? 0)
      }
    }
    if (info && now - touched > TEMP_MIN_AGE_MS) found.push(path)
  }
  return found
}

/**
 * Counts what could be removed, without removing it.
 *
 * @returns how many leftovers and how many bytes
 */
export async function scanTemp(): Promise<TempReport> {
  const paths = await leftovers(Date.now())
  let bytes = 0
  for (const path of paths) bytes += await sizeOf(path)
  return { files: paths.length, bytes }
}

/**
 * Removes the leftovers.
 *
 * @returns how many were removed and the space freed
 */
export async function cleanTemp(): Promise<TempReport> {
  const paths = await leftovers(Date.now())
  const freed: TempReport = { files: 0, bytes: 0 }
  for (const path of paths) {
    const bytes = await sizeOf(path)
    try {
      await rm(path, { recursive: true, force: true })
      freed.files += 1
      freed.bytes += bytes
    } catch {
      // In use or protected: it stays, and the next cleaning tries again.
    }
  }
  return freed
}

ipcMain.handle('temp:scan', () => scanTemp())
ipcMain.handle('temp:clean', () => cleanTemp())

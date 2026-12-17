// Nearly-full disk: a line in Settings › Data and one notification a day at most.
// ! Only the window asks (IPC, not `operations.ts`): where the disk is stays on the computer.
import { ipcMain, Notification } from 'electron'
import { statfs as realStatfs } from 'node:fs/promises'
import { dirname } from 'node:path'
import { isDiskLow, leastSpace, mayNotify, type DiskSpace } from '../shared/diskSpace'
import { computerTexts } from './language'
import { copiesFolder, filePath } from './storage/disk'

/** The `statfs` of Node, or a fake one in a test. */
type Statfs = (path: string) => Promise<{ bavail: number | bigint; bsize: number | bigint }>

/**
 * Free bytes on the disk that holds a folder. A folder not made yet counts as the one above it.
 *
 * @param folder The folder.
 * @param statfs Reads a disk; Node's by default.
 * @returns bytes, or null when the disk cannot be read
 * @example await freeSpaceOf('/Users/me/Library/Application Support/Lume', fake) // 4_000_000_000
 */
export async function freeSpaceOf(folder: string, statfs: Statfs = realStatfs): Promise<number | null> {
  let path = folder
  for (;;) {
    try {
      const disk = await statfs(path)
      return Number(disk.bavail) * Number(disk.bsize)
    } catch {
      // Not there yet, or not readable: try the folder above, until the root.
      if (dirname(path) === path) return null
      path = dirname(path)
    }
  }
}

/**
 * Free space where the chats and their copies live, and whether it is low.
 *
 * @param statfs Reads a disk; Node's by default.
 * @returns the tighter of the two disks
 */
export async function diskSpace(statfs: Statfs = realStatfs): Promise<DiskSpace> {
  const free = leastSpace(
    await Promise.all([freeSpaceOf(dirname(filePath()), statfs), freeSpaceOf(copiesFolder(), statfs)])
  )
  return { free, low: isDiskLow(free) }
}

let lastNoticeAt = 0

/** Looks at the disk and, if it is low and a day has passed since the last time, says so once. */
async function watch(): Promise<void> {
  const space = await diskSpace()
  if (!space.low || !mayNotify(lastNoticeAt, Date.now())) return
  if (!Notification?.isSupported?.()) return
  lastNoticeAt = Date.now()
  new Notification({ title: 'Fioca', body: computerTexts().computer.diskLow }).show()
}

// A little after the app opens (the notification centre is ready by then), then every hour.
// The notification itself keeps to once a day.
ipcMain.handle('disk:space', () => diskSpace())
setTimeout(() => void watch(), 30_000).unref()
setInterval(() => void watch(), 60 * 60 * 1000).unref()

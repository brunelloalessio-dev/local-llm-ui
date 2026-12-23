/**
 * Where a new PDF goes: always where the person says, in the system's own dialog, and never over an original.
 */
import { dialog, type BrowserWindow } from 'electron'
import { existsSync, statSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'
import { computerTexts } from './language'

/** The two questions to the person: where the file goes, or in which folder the parts go. Null when closed. */
export type SaveDialogs = {
  file: (name: string) => Promise<string | null>
  folder: () => Promise<string | null>
}

/** A name not taken yet in a folder: `contratto-1.pdf`, or `contratto-1 (2).pdf`. */
export function freeName(folder: string, name: string): string {
  for (let copy = 1; ; copy += 1) {
    const path = join(folder, copy === 1 ? `${name}.pdf` : `${name} (${copy}).pdf`)
    if (!existsSync(path)) return path
  }
}

/**
 * Whether two paths lead to the same file. ! By its number on the disk: the same file can be named in many ways (a
 * link, another case of the letters), and comparing the names would let an original be written over.
 */
function sameFile(one: string, other: string): boolean {
  const [a, b] = [one, other].map((path) => statSync(path, { bigint: true, throwIfNoEntry: false }))
  return Boolean(a && b && a.dev === b.dev && a.ino === b.ino)
}

/**
 * Asks where one PDF goes and writes it there.
 *
 * @param bytes - the new file
 * @param options.name - the name proposed
 * @param options.dialogs - where to ask
 * @param options.originals - the paths that must not be written over
 * @returns what it was saved as, `null` when the dialog was closed, `original` when an original was chosen
 */
export async function saveOne(
  bytes: Uint8Array,
  options: { name: string; dialogs: SaveDialogs; originals: string[] }
): Promise<{ savedAs: string } | 'original' | null> {
  const picked = await options.dialogs.file(options.name)
  if (!picked) return null
  const named = /\.pdf$/i.test(picked)
  // ! The system asked about the name as it was written: with «.pdf» added it may be another file, never replaced.
  const target = named ? picked : freeName(dirname(picked), basename(picked))
  if (options.originals.some((original) => sameFile(original, target))) return 'original'
  await writeFile(target, bytes, { flag: named ? 'w' : 'wx' })
  return { savedAs: basename(target) }
}

/** The system's dialogs, on the window that asked. */
export function systemDialogs(parent: BrowserWindow | null): SaveDialogs {
  const words = computerTexts().pdf
  return {
    file: async (name) => {
      const options = { title: words.saveTitle, defaultPath: name, filters: [{ name: 'PDF', extensions: ['pdf'] }] }
      const result = parent ? await dialog.showSaveDialog(parent, options) : await dialog.showSaveDialog(options)
      return result.canceled || !result.filePath ? null : result.filePath
    },
    folder: async () => {
      const options = {
        title: words.folderTitle,
        message: words.folderTitle,
        properties: ['openDirectory', 'createDirectory'] as ('openDirectory' | 'createDirectory')[]
      }
      const result = parent ? await dialog.showOpenDialog(parent, options) : await dialog.showOpenDialog(options)
      return result.canceled ? null : (result.filePaths[0] ?? null)
    }
  }
}

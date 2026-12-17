// Looks through a folder chosen for the project documents: every file in it and in its subfolders.
// ! Only called from the window after the folder dialog, like the rest of the project documents.
import { readdirSync, statSync } from 'fs'
import { join } from 'path'
import { PROJECT_FOLDER_DEPTH_MAX, PROJECT_FOLDER_SCAN_MAX } from '../shared/limits'
import type { FoundFile } from '../shared/folderPick'

/** Folders that hold other people's files or build output: never worth reading as documents. */
const SKIPPED_FOLDERS = new Set(['node_modules', '__macosx'])

/**
 * Every file under a folder, at most `PROJECT_FOLDER_DEPTH_MAX` levels down and `PROJECT_FOLDER_SCAN_MAX`
 * entries in all. Hidden files and folders are not looked at; a link counts as what it points to.
 * A folder that cannot be opened is skipped, so one locked subfolder does not stop the rest.
 *
 * @param root - the folder chosen
 * @returns the files, each with its path under `root` (with `/`) and its size
 */
export function walkFolder(root: string): FoundFile[] {
  const found: FoundFile[] = []
  let seen = 0
  const visit = (folder: string, prefix: string, depth: number): void => {
    let entries
    try {
      entries = readdirSync(folder, { withFileTypes: true })
    } catch {
      return
    }
    for (const entry of entries) {
      if (entry.name.startsWith('.') || entry.name.startsWith('~$') || seen >= PROJECT_FOLDER_SCAN_MAX) continue
      seen += 1
      const path = join(folder, entry.name)
      try {
        const info = statSync(path)
        if (info.isFile()) found.push({ rel: prefix + entry.name, size: info.size })
        else if (
          info.isDirectory() &&
          depth < PROJECT_FOLDER_DEPTH_MAX &&
          !SKIPPED_FOLDERS.has(entry.name.toLowerCase())
        )
          visit(path, `${prefix}${entry.name}/`, depth + 1)
      } catch {
        continue
      }
    }
  }
  visit(root, '', 0)
  return found
}

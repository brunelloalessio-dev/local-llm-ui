// Which files of a folder go into the project documents. Pure: the walk on disk is in the window's code.
import { FILE_MAX } from './limits'

/** One file found in the folder: its path under the chosen folder (with `/`) and its size. */
export type FoundFile = { rel: string; size: number }

/** What was chosen: the files to read, and why the others stay out. */
export type FolderPick = {
  take: FoundFile[]
  tooBig: string[]
  noRoom: string[]
  /** Files of a kind Fioca does not read, only counted. */
  otherKinds: number
}

/**
 * Chooses the files to read: only the kinds Fioca reads, none over the size limit, and no more than there is room for.
 * Files are taken in name order, so the same folder gives the same choice every time.
 *
 * @param found - every file seen in the folder
 * @param extensions - the kinds read, lower case, without the dot
 * @param room - how many more documents the project can hold
 * @returns the files taken and the ones left out, by reason
 */
export function pickFolderFiles(found: FoundFile[], extensions: readonly string[], room: number): FolderPick {
  const pick: FolderPick = { take: [], tooBig: [], noRoom: [], otherKinds: 0 }
  const sorted = [...found].sort((a, b) => a.rel.localeCompare(b.rel, 'it'))
  for (const file of sorted) {
    const dot = file.rel.lastIndexOf('.')
    const ext = dot < 0 ? '' : file.rel.slice(dot + 1).toLowerCase()
    if (!extensions.includes(ext)) pick.otherKinds += 1
    else if (file.size > FILE_MAX) pick.tooBig.push(file.rel)
    else if (pick.take.length >= Math.max(0, room)) pick.noRoom.push(file.rel)
    else pick.take.push(file)
  }
  return pick
}

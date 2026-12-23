/**
 * Moves files for «Smista i Download», and puts them back.
 *
 * ! Nothing is ever deleted or written over, and no moment exists in which a file is nowhere. The list of what is going
 * to move is on the disk before the first file does. A file gets its new name as a second link, which fails if the name
 * is taken, and only then loses the old one: whatever stops the computer in between leaves it with one name or with both.
 * On another disk it is copied beside its place under a name of its own, compared, put in place, and only then removed.
 */
import { createHash, randomUUID } from 'node:crypto'
import {
  closeSync,
  constants,
  createReadStream,
  existsSync,
  fsyncSync,
  lstatSync,
  openSync,
  readFileSync,
  realpathSync,
  rmdirSync,
  writeFileSync,
  type BigIntStats
} from 'node:fs'
import { copyFile, link, open, rename, rm, unlink, utimes } from 'node:fs/promises'
import { basename, dirname, extname, join } from 'node:path'
import { app } from 'electron'
import { isObject, isText } from '../shared/validate'
import { replaceFile } from './storage/disk'

/** A file to move, with what tells it from any other. `part` is its name while it is copied to another disk. */
export type PlannedMove = {
  from: string
  to: string
  part: string
  dev: string
  ino: string
  size: string
  /** When it was last changed, in milliseconds. */
  changed: number
}

/** The last tidying: what moved, and the folders made for it, outer ones first. */
export type TidyJournal = { at: number; folders: string[]; moves: PlannedMove[] }

/** The steps a disk may refuse; a test replaces them. */
export type MoveSteps = { link: typeof link; unlink: typeof unlink }
const STEPS: MoveSteps = { link, unlink }

/** A file that could not lose its old name, nor the new one just made: it is in both places. */
export class TwiceError extends Error {}

const journalPath = () => join(app.getPath('userData'), 'tidy-last.json')

/** What is at a path, a link as itself; null when there is nothing. */
export function statOf(path: string): BigIntStats | null {
  try {
    return lstatSync(path, { bigint: true })
  } catch {
    return null
  }
}

/**
 * Plans the move of a file.
 *
 * @param from - where it is
 * @param to - where it goes
 * @returns the move, or null when it is not an ordinary file
 */
export function planMove(from: string, to: string): PlannedMove | null {
  const stat = statOf(from)
  if (!stat?.isFile()) return null
  return {
    from,
    to,
    part: join(dirname(to), `.${randomUUID()}.fioca-part`),
    dev: String(stat.dev),
    ino: String(stat.ino),
    size: String(stat.size),
    changed: Number(stat.mtimeMs)
  }
}

/** Whether what is at a path is the file of a move: the very same one, or its copy on another disk. */
function isFileOf(stat: BigIntStats | null, move: PlannedMove): boolean {
  if (!stat?.isFile()) return false
  if (String(stat.dev) === move.dev && String(stat.ino) === move.ino) return true
  // Some disks keep the time to the two seconds.
  return String(stat.size) === move.size && Math.abs(Number(stat.mtimeMs) - move.changed) <= 2000
}

/** The fingerprint of a file, read a piece at a time. */
function printOf(path: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = createHash('sha256')
    createReadStream(path)
      .on('data', (piece) => hash.update(piece))
      .on('error', reject)
      .on('end', () => resolve(hash.digest('hex')))
  })
}

/** Whether two files hold the same bytes. */
const sameBytes = async (one: string, other: string): Promise<boolean> =>
  (await printOf(one)) === (await printOf(other))

/** Makes sure a file is on the disk, and not only on its way. */
async function settle(path: string): Promise<void> {
  const file = await open(path, 'r+').catch(() => open(path, 'r'))
  // Some disks do not know how: what the system does by itself has to be enough there.
  await file.sync().catch(() => undefined)
  await file.close()
}

/** Gives a finished copy its real name, never one that is taken. */
async function putInPlace(part: string, to: string, steps: MoveSteps): Promise<void> {
  try {
    await steps.link(part, to)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') throw error
    // A disk without links: the name is taken with an empty file first, which fails if it is there already.
    await (await open(to, 'wx')).close()
    try {
      await rename(part, to)
    } catch (failed) {
      // The empty file is ours: made a moment ago, and nothing was put in it.
      if (statOf(to)?.size === 0n) await unlink(to).catch(() => undefined)
      throw failed
    }
    return
  }
  // The copy has its real name: a second one that stays behind is hidden, and harms nobody.
  await unlink(part).catch(() => undefined)
}

/**
 * Moves one file. ! It throws when the new name is taken, and then nothing has changed.
 *
 * @param move - the move, already in the journal
 * @param steps - the steps of the disk
 */
export async function moveOne({ from, to, part }: PlannedMove, steps: MoveSteps = STEPS): Promise<void> {
  try {
    await steps.link(from, to)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') throw error
    // Another disk, or one without links.
    if (statOf(to)) throw new Error('taken')
    try {
      const stat = statOf(from)
      await copyFile(from, part, constants.COPYFILE_EXCL)
      if (stat) await utimes(part, Number(stat.atimeMs) / 1000, Number(stat.mtimeMs) / 1000)
      await settle(part)
      if (!(await sameBytes(from, part))) throw new Error('copy')
      await putInPlace(part, to, steps)
    } catch (failed) {
      await rm(part, { force: true })
      throw failed
    }
  }
  try {
    await steps.unlink(from)
  } catch (error) {
    // The old name cannot be taken away: a program holds the file open, or it is locked. One name is enough, the old
    // one. ! Only while the old one is really there.
    if (statOf(from)?.isFile()) await steps.unlink(to).catch(() => undefined)
    // Not even the new one goes away: the file is in both places, and whoever asked has to say so.
    throw statOf(from) && statOf(to) ? new TwiceError() : error
  }
}

/** Writes the journal so that it is whole or not there, and really on the disk. */
export function writeJournal(journal: TidyJournal): void {
  const path = journalPath()
  writeFileSync(`${path}.tmp`, JSON.stringify(journal))
  const file = openSync(`${path}.tmp`, 'r+')
  try {
    fsyncSync(file)
  } finally {
    closeSync(file)
  }
  replaceFile(`${path}.tmp`, path)
}

/** @returns the last tidying, or null when there is none to undo */
export function readJournal(): TidyJournal | null {
  try {
    const value: unknown = JSON.parse(readFileSync(journalPath(), 'utf8'))
    if (!isObject(value) || !Array.isArray(value.moves) || !Array.isArray(value.folders)) return null
    const texts = ['from', 'to', 'part', 'dev', 'ino', 'size'] as const
    const moves = value.moves.filter(
      (move): move is PlannedMove =>
        isObject(move) && texts.every((name) => isText(move[name])) && Number.isFinite(move.changed)
    )
    return moves.length ? { at: Number(value.at) || 0, folders: value.folders.filter(isText), moves } : null
  } catch {
    return null
  }
}

/**
 * What of the last tidying is still halfway: a file with both names or with a copy, or one whose copy was not finished.
 * ! Another tidying must not make them forgotten.
 */
export const pendingMoves = (journal: TidyJournal | null): PlannedMove[] =>
  (journal?.moves ?? []).filter(
    (move) => existsSync(move.part) || (isFileOf(statOf(move.from), move) && isFileOf(statOf(move.to), move))
  )

/** Forgets the last tidying. */
export const forgetJournal = (): Promise<void> => rm(journalPath(), { force: true })

/** A name in the same folder that nothing has: «bolletta (2).pdf». */
export function freeFile(path: string, taken: (path: string) => boolean = () => false): string {
  const [folder, ending] = [dirname(path), extname(path)]
  const name = basename(path, ending)
  for (let copy = 1; ; copy += 1) {
    const one = copy === 1 ? path : join(folder, `${name} (${copy})${ending}`)
    if (!statOf(one) && !taken(one)) return one
  }
}

/** Whether two paths are one entry of the disk, once the links of their folders are followed. */
function samePlace(one: string, other: string): boolean {
  try {
    const real = (path: string) => join(realpathSync.native(dirname(path)), basename(path)).toLowerCase()
    return real(one) === real(other)
  } catch {
    // ! When in doubt nothing is taken away.
    return true
  }
}

/** How a file went back: `back`; `there`, it had never moved; `changed` or `missing`, it stays as it is. */
type Returned = 'back' | 'there' | 'changed' | 'missing'

/** Puts one file back where it was. */
async function returnOne(move: PlannedMove, steps: MoveSteps): Promise<Returned> {
  const [old, now] = [statOf(move.from), statOf(move.to)]
  if (isFileOf(old, move)) {
    // Stopped halfway: the file has both names, or a finished copy. The old one is the one that stays.
    // ! Two names only when the disk counts two: a folder turned into a link would show the one file at both paths, and
    // ! taking a name away would take the file.
    const same = now && old && now.ino === old.ino && now.dev === old.dev
    if (same) {
      if (now.nlink > 1n && !samePlace(move.from, move.to)) await steps.unlink(move.to)
    } else if (isFileOf(now, move) && (await sameBytes(move.from, move.to))) await steps.unlink(move.to)
    // The empty file that kept the name for a copy.
    else if (now?.size === 0n && move.size !== '0' && existsSync(move.part)) await steps.unlink(move.to)
    await rm(move.part, { force: true })
    return 'there'
  }
  if (!now) return 'missing'
  if (!isFileOf(now, move)) return 'changed'
  const back = planMove(move.to, freeFile(move.from))
  if (!back) return 'changed'
  await moveOne(back, steps)
  return 'back'
}

/** How an undo ended: files put back, those changed or gone since, and those that could not be moved now. */
export type UndoResult = { back: number; changed: number; missing: number; failed: number }

/**
 * Puts everything of the last tidying back. It can be stopped and done again: a file already back is left alone.
 *
 * @param journal - the last tidying
 * @param steps - the steps of the disk
 * @returns how it went; what failed stays in the journal, to try again
 */
export async function undoMoves(journal: TidyJournal, steps: MoveSteps = STEPS): Promise<UndoResult> {
  const result: UndoResult = { back: 0, changed: 0, missing: 0, failed: 0 }
  const left: PlannedMove[] = []
  for (const move of journal.moves) {
    try {
      const how = await returnOne(move, steps)
      if (how === 'back' || how === 'changed' || how === 'missing') result[how] += 1
    } catch {
      result.failed += 1
      left.push(move)
    }
  }
  if (left.length) {
    writeJournal({ ...journal, moves: left })
    return result
  }
  // Only the folders made then, and only if nothing is in them: `rmdir` refuses the others.
  for (const folder of [...journal.folders].reverse())
    try {
      rmdirSync(folder)
    } catch {
      /* Somebody put something in it. */
    }
  await forgetJournal()
  return result
}

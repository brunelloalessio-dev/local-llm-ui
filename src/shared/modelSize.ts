import type { OllamaStatus } from './types'

/**
 * Writes a size in bytes the way a person reads disk space: GB with one decimal, MB below that.
 *
 * @param bytes - the size
 * @param decimal - the decimal separator of the language, "," or "."
 * @returns for example "8,1 GB" or "640 MB"
 * @example formatSize(8_100_000_000, ',') // '8,1 GB'
 */
export function formatSize(bytes: number, decimal: string): string {
  const gb = bytes / 1e9
  if (gb >= 1) return `${gb.toFixed(1).replace('.', decimal)} GB`
  return `${Math.max(1, Math.round(bytes / 1e6))} MB`
}

/** How a model sits in the memory of this computer. */
export type ModelFit = 'fits' | 'tight' | 'tooBig'

/** Room a model needs beyond its weight on disk: the context and what it works with. */
const LOAD_MARGIN = 1.2

/**
 * Whether loading the model of the chat will find too little free memory: it is kept on this computer,
 * it is not loaded yet, and the free memory plus what the loaded models would give back is not enough.
 * Only a hint, to say before sending that the answer may be slow.
 *
 * @param status - what the model server says, with the memory of this computer
 * @param model - the model of the chat
 * @returns true when the memory looks too short
 * @example shortOfMemory({ sizes: { m: 10e9 }, loaded: [], available: 6e9 }, 'm') // true
 */
export function shortOfMemory(
  status: Pick<OllamaStatus, 'sizes' | 'loaded' | 'available' | 'inMemory'>,
  model: string
): boolean {
  const size = status.sizes?.[model]
  if (!size || status.available === undefined || status.loaded.includes(model)) return false
  return status.available + (status.inMemory ?? 0) < size * LOAD_MARGIN
}

/**
 * Whether a model fits in memory, as a hint only: up to 60% of it fits, up to 80% it is tight,
 * above it is too big (the system and the context need the rest).
 *
 * @param bytes - the size of the model on disk
 * @param memory - the memory it has to fit in, or null when unknown
 * @returns the verdict, or null when there is nothing to judge
 * @example modelFit(9e9, 16 * 1024 ** 3) // 'fits'
 */
export function modelFit(bytes: number, memory: number | null | undefined): ModelFit | null {
  if (!memory || memory <= 0 || bytes <= 0) return null
  const share = bytes / memory
  return share <= 0.6 ? 'fits' : share <= 0.8 ? 'tight' : 'tooBig'
}

/** Bytes of a 4-bit model for each billion parameters: a rough rule, only good for a hint. */
const BYTES_PER_BILLION = 0.6e9

/**
 * A guess of the download size from the size written in a model name, such as «26b» or «270m».
 * ! Only an estimate: it ignores the quantization and, for models that name active parameters too
 * (`26b-a4b`), takes the first number, the whole model.
 *
 * @param name - the model name as typed, for example `qwen3:8b`
 * @returns the estimated bytes, or null when the name does not say a size
 * @example estimatedBytes('qwen3:8b') // 4_800_000_000
 */
export function estimatedBytes(name: string): number | null {
  return bytesForBillions(billionsIn(name))
}

/**
 * The estimated download of a 4-bit model with this many billion parameters.
 *
 * @param billions - parameters in billions, or null
 * @returns bytes, or null when there is no size
 */
export function bytesForBillions(billions: number | null): number | null {
  return billions && billions > 0 ? Math.round(billions * BYTES_PER_BILLION) : null
}

/** The size in billions of parameters a model name says, or null. */
function billionsIn(name: string): number | null {
  const found = /(?:^|[:\-_/])(\d+(?:\.\d+)?)([bm])(?=$|[-_:.])/i.exec(name.trim())
  if (!found) return null
  return Number(found[1]) / (found[2].toLowerCase() === 'm' ? 1000 : 1)
}

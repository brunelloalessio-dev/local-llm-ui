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

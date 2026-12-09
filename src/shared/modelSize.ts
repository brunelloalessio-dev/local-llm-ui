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

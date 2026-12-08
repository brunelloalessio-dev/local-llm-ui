/** Where a path may begin: file://, home, an absolute path or a Windows drive. */
const PATH_START = /(^|[\s"'“«(])(file:\/\/|~[\\/]|\/(?=[^\s/])|[a-z]:[\\/])/gi
/** Closing mark for each opening quote. */
const CLOSING_QUOTE: Record<string, string> = { '"': '"', "'": "'", '“': '”', '«': '»' }
/** Paths looked at in a single message. */
const PATHS_MAX = 8

/**
 * The files and folders of the computer written in a message. Each one gets several
 * candidates, longest first: a name may contain spaces, and only the disk knows where it ends.
 *
 * @param text The message.
 * @returns A list of candidate lists, at most `PATHS_MAX`.
 */
export function pathsInText(text: string): string[][] {
  const found: string[][] = []
  for (const line of text.split(/\r?\n/)) {
    for (const match of line.matchAll(PATH_START)) {
      const start = match.index + match[1].length
      const rest = line.slice(start, start + 600)
      const closing = CLOSING_QUOTE[match[1]]
      const end = closing ? rest.indexOf(closing) : -1
      // In quotes that is the path; if it does not exist, shorter ones are still tried.
      found.push(end > 0 ? [rest.slice(0, end), ...shortened(rest)] : shortened(rest))
      if (found.length >= PATHS_MAX) return found
    }
  }
  return found
}

/**
 * Candidates obtained by dropping words and final punctuation from the end.
 *
 * @param rest The line from where the path starts.
 */
function shortened(rest: string): string[] {
  // Dragged into a terminal, a space arrives as «\ ».
  const clean = /^~?\//.test(rest) ? rest.replace(/\\(?=[^\\/])/g, '') : rest
  const words = clean.split(/(?=\s)/).slice(0, 24)
  const candidates = new Set<string>()
  for (let count = words.length; count > 0; count -= 1) {
    const whole = words.slice(0, count).join('').trimEnd()
    candidates.add(whole)
    candidates.add(whole.replace(/[.,;:!?)\]»”"']+$/, ''))
  }
  candidates.delete('')
  return [...candidates]
}

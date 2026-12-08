/**
 * Fioca only launches a file called python or python3 (python.exe on Windows).
 * ! This is a safety check on the path set by the user.
 *
 * @param filePath Full path or name.
 * @example isPythonName('/usr/bin/python3.12') // true
 */
export function isPythonName(filePath: string): boolean {
  const name = filePath.trim().split(/[/\\]/).pop() || ''
  return /^python(\d+(\.\d+)?)?(\.exe)?$/i.test(name)
}

/**
 * The search library needs Python 3.10 or newer.
 *
 * @param version A version string starting with the number, e.g. '3.12.4'.
 */
export function isVersionEnough(version: string): boolean {
  const match = /^\s*(\d+)\.(\d+)/.exec(version)
  if (!match) return false
  const [major, minor] = [Number(match[1]), Number(match[2])]
  return major > 3 || (major === 3 && minor >= 10)
}

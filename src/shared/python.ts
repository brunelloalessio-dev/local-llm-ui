/**
 * Fioca only launches a file called python or python3 (python.exe on Windows).
 * ! This is a safety check on the path set by the user.
 *
 * @param percorso Full path or name.
 * @example nomeDiPython('/usr/bin/python3.12') // true
 */
export function nomeDiPython(percorso: string): boolean {
  const nome = percorso.trim().split(/[/\\]/).pop() || ''
  return /^python(\d+(\.\d+)?)?(\.exe)?$/i.test(nome)
}

/**
 * The search library needs Python 3.10 or newer.
 *
 * @param versione A version string starting with the number, e.g. '3.12.4'.
 */
export function versioneBasta(versione: string): boolean {
  const trovata = /^\s*(\d+)\.(\d+)/.exec(versione)
  if (!trovata) return false
  const [maggiore, minore] = [Number(trovata[1]), Number(trovata[2])]
  return maggiore > 3 || (maggiore === 3 && minore >= 10)
}

/** Fioca lancia solo un file che si chiama python o python3 (su Windows python.exe). */
export function nomeDiPython(percorso: string): boolean {
  const nome = percorso.trim().split(/[/\\]/).pop() || ''
  return /^python(\d+(\.\d+)?)?(\.exe)?$/i.test(nome)
}

/** La libreria della ricerca vuole Python 3.10 o più recente. */
export function versioneBasta(versione: string): boolean {
  const trovata = /^\s*(\d+)\.(\d+)/.exec(versione)
  if (!trovata) return false
  const [maggiore, minore] = [Number(trovata[1]), Number(trovata[2])]
  return maggiore > 3 || (maggiore === 3 && minore >= 10)
}

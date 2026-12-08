/** Where a path may begin: file://, home, an absolute path or a Windows drive. */
const INIZIO = /(^|[\s"'“«(])(file:\/\/|~[\\/]|\/(?=[^\s/])|[a-z]:[\\/])/gi
/** Closing mark for each opening quote. */
const CHIUDE: Record<string, string> = { '"': '"', "'": "'", '“': '”', '«': '»' }
/** Paths looked at in a single message. */
const PERCORSI_MAX = 8

/**
 * The files and folders of the computer written in a message. Each one gets several
 * candidates, longest first: a name may contain spaces, and only the disk knows where it ends.
 *
 * @param testo The message.
 * @returns A list of candidate lists, at most `PERCORSI_MAX`.
 */
export function percorsiNelTesto(testo: string): string[][] {
  const trovati: string[][] = []
  for (const riga of testo.split(/\r?\n/)) {
    for (const match of riga.matchAll(INIZIO)) {
      const inizio = match.index + match[1].length
      const resto = riga.slice(inizio, inizio + 600)
      const chiusura = CHIUDE[match[1]]
      const fine = chiusura ? resto.indexOf(chiusura) : -1
      // In quotes that is the path; if it does not exist, shorter ones are still tried.
      trovati.push(fine > 0 ? [resto.slice(0, fine), ...accorciati(resto)] : accorciati(resto))
      if (trovati.length >= PERCORSI_MAX) return trovati
    }
  }
  return trovati
}

/**
 * Candidates obtained by dropping words and final punctuation from the end.
 *
 * @param resto The line from where the path starts.
 */
function accorciati(resto: string): string[] {
  // Dragged into a terminal, a space arrives as «\ ».
  const pulito = /^~?\//.test(resto) ? resto.replace(/\\(?=[^\\/])/g, '') : resto
  const parole = pulito.split(/(?=\s)/).slice(0, 24)
  const candidati = new Set<string>()
  for (let quante = parole.length; quante > 0; quante -= 1) {
    const intero = parole.slice(0, quante).join('').trimEnd()
    candidati.add(intero)
    candidati.add(intero.replace(/[.,;:!?)\]»”"']+$/, ''))
  }
  candidati.delete('')
  return [...candidati]
}

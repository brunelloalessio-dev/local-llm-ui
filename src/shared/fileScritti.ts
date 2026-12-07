const INIZIO = /(^|[\s"'“«(])(file:\/\/|~[\\/]|\/(?=[^\s/])|[a-z]:[\\/])/gi
const CHIUDE: Record<string, string> = { '"': '"', "'": "'", '“': '”', '«': '»' }
const PERCORSI_MAX = 8

/**
 * I file e le cartelle del computer scritti in un messaggio. Per ognuno più candidati,
 * dal più lungo: un nome può avere spazi, e solo il disco sa dove finisce.
 */
export function percorsiNelTesto(testo: string): string[][] {
  const trovati: string[][] = []
  for (const riga of testo.split(/\r?\n/)) {
    for (const match of riga.matchAll(INIZIO)) {
      const inizio = match.index + match[1].length
      const resto = riga.slice(inizio, inizio + 600)
      const chiusura = CHIUDE[match[1]]
      const fine = chiusura ? resto.indexOf(chiusura) : -1
      // Tra virgolette il percorso è quello; se non esiste si prova comunque ad accorciare.
      trovati.push(fine > 0 ? [resto.slice(0, fine), ...accorciati(resto)] : accorciati(resto))
      if (trovati.length >= PERCORSI_MAX) return trovati
    }
  }
  return trovati
}

function accorciati(resto: string): string[] {
  // Trascinato nel terminale, uno spazio arriva come «\ ».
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

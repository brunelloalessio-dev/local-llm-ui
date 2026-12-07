/**
 * Il minimo di mDNS per farsi trovare come lume.local dove manca dns-sd (Windows):
 * si risponde a una sola domanda, «che indirizzo ha questo nome?».
 */
const INDIRIZZO = 1
const TUTTO = 255

/** Un nome nel pacchetto: pezzi preceduti dalla lunghezza, a volte con un rimando indietro. */
function leggiNome(pacchetto: Uint8Array, da: number): { nome: string; dopo: number } | null {
  const parti: string[] = []
  let posto = da
  let dopo = 0
  let rimandi = 0
  while (parti.length < 32) {
    const lunghezza = pacchetto[posto]
    if (lunghezza === undefined) return null
    if (lunghezza === 0) return { nome: parti.join('.').toLowerCase(), dopo: dopo || posto + 1 }
    if ((lunghezza & 0xc0) === 0xc0) {
      const altro = pacchetto[posto + 1]
      rimandi += 1
      if (altro === undefined || rimandi > 8) return null
      dopo ||= posto + 2
      posto = ((lunghezza & 0x3f) << 8) | altro
      continue
    }
    if (posto + 1 + lunghezza > pacchetto.length) return null
    parti.push(String.fromCharCode(...pacchetto.subarray(posto + 1, posto + 1 + lunghezza)))
    posto += 1 + lunghezza
  }
  return null
}

export function chiedeIndirizzo(pacchetto: Uint8Array, nome: string): boolean {
  // Le risposte degli altri hanno il primo bit acceso: non si risponde a una risposta.
  if (pacchetto.length < 12 || pacchetto[2] & 0x80) return false
  const domande = (pacchetto[4] << 8) | pacchetto[5]
  let posto = 12
  for (let i = 0; i < domande; i += 1) {
    const letto = leggiNome(pacchetto, posto)
    if (!letto || letto.dopo + 4 > pacchetto.length) return false
    const tipo = (pacchetto[letto.dopo] << 8) | pacchetto[letto.dopo + 1]
    if (letto.nome === nome.toLowerCase() && (tipo === INDIRIZZO || tipo === TUTTO)) return true
    posto = letto.dopo + 4
  }
  return false
}

export function rispostaIndirizzo(nome: string, indirizzo: string, secondi = 120): Uint8Array {
  const pezzi = nome.split('.').flatMap((parte) => [parte.length, ...Array.from(parte, (c) => c.charCodeAt(0))])
  return new Uint8Array([
    // intestazione: è una risposta, con un record
    0, 0, 0x84, 0, 0, 0, 0, 1, 0, 0, 0, 0,
    ...pezzi, 0,
    0, INDIRIZZO,
    // internet, e «butta via quello che sapevi prima»
    0x80, 1,
    (secondi >>> 24) & 255, (secondi >>> 16) & 255, (secondi >>> 8) & 255, secondi & 255,
    0, 4,
    ...indirizzo.split('.').map(Number)
  ])
}

/**
 * The minimum of mDNS needed to be found as lume.local where dns-sd is missing (Windows):
 * only one question is answered, «what is the address of this name?».
 */
/** DNS record type A. */
const INDIRIZZO = 1
/** DNS question type asking for any record. */
const TUTTO = 255

/**
 * Reads a name in a packet: labels preceded by their length, sometimes with a pointer back.
 *
 * @param pacchetto The raw packet.
 * @param da Offset where the name starts.
 * @returns The name in lower case and the offset right after it, or null if malformed.
 */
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
      // The reading resumes after the first pointer, not after where it leads.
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

/**
 * Tells whether a packet asks for the address of our name.
 *
 * @param pacchetto The raw packet from the network.
 * @param nome The name we answer to, e.g. 'lume.local'.
 */
export function chiedeIndirizzo(pacchetto: Uint8Array, nome: string): boolean {
  // Other devices' answers have the top bit set: never answer an answer.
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

/**
 * Builds the answer giving our address.
 *
 * @param nome The name asked.
 * @param indirizzo IPv4 address in dotted form.
 * @param secondi How long the others may remember it.
 * @returns The packet to send.
 */
export function rispostaIndirizzo(nome: string, indirizzo: string, secondi = 120): Uint8Array {
  const pezzi = nome.split('.').flatMap((parte) => [parte.length, ...Array.from(parte, (c) => c.charCodeAt(0))])
  return new Uint8Array([
    // header: it is an answer, with one record
    0, 0, 0x84, 0, 0, 0, 0, 1, 0, 0, 0, 0,
    ...pezzi, 0,
    0, INDIRIZZO,
    // internet class, and «throw away what you knew before»
    0x80, 1,
    (secondi >>> 24) & 255, (secondi >>> 16) & 255, (secondi >>> 8) & 255, secondi & 255,
    0, 4,
    ...indirizzo.split('.').map(Number)
  ])
}

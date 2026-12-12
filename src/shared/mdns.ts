/**
 * The minimum of mDNS needed to be found as lume.local where dns-sd is missing (Windows):
 * one question is answered and one is asked, «what is the address of this name?».
 */
/** DNS record type A. */
const A_RECORD = 1
/** DNS question type asking for any record. */
const ANY_RECORD = 255

/**
 * Reads a name in a packet: labels preceded by their length, sometimes with a pointer back.
 *
 * @param packet The raw packet.
 * @param from Offset where the name starts.
 * @returns The name in lower case and the offset right after it, or null if malformed.
 */
function readName(packet: Uint8Array, from: number): { nome: string; dopo: number } | null {
  const labels: string[] = []
  let offset = from
  let after = 0
  let jumps = 0
  while (labels.length < 32) {
    const length = packet[offset]
    if (length === undefined) return null
    if (length === 0) return { nome: labels.join('.').toLowerCase(), dopo: after || offset + 1 }
    if ((length & 0xc0) === 0xc0) {
      const low = packet[offset + 1]
      jumps += 1
      if (low === undefined || jumps > 8) return null
      // The reading resumes after the first pointer, not after where it leads.
      after ||= offset + 2
      offset = ((length & 0x3f) << 8) | low
      continue
    }
    if (offset + 1 + length > packet.length) return null
    labels.push(String.fromCharCode(...packet.subarray(offset + 1, offset + 1 + length)))
    offset += 1 + length
  }
  return null
}

/**
 * Tells whether a packet asks for the address of our name.
 *
 * @param packet The raw packet from the network.
 * @param name The name we answer to, e.g. 'lume.local'.
 */
export function asksForAddress(packet: Uint8Array, name: string): boolean {
  // Other devices' answers have the top bit set: never answer an answer.
  if (packet.length < 12 || packet[2] & 0x80) return false
  const questions = (packet[4] << 8) | packet[5]
  let offset = 12
  for (let i = 0; i < questions; i += 1) {
    const read = readName(packet, offset)
    if (!read || read.dopo + 4 > packet.length) return false
    const type = (packet[read.dopo] << 8) | packet[read.dopo + 1]
    if (read.nome === name.toLowerCase() && (type === A_RECORD || type === ANY_RECORD)) return true
    offset = read.dopo + 4
  }
  return false
}

/**
 * Builds the answer giving our address.
 *
 * @param name The name asked.
 * @param address IPv4 address in dotted form.
 * @param seconds How long the others may remember it.
 * @returns The packet to send.
 */
export function addressReply(name: string, address: string, seconds = 120): Uint8Array {
  const encoded = name.split('.').flatMap((label) => [label.length, ...Array.from(label, (c) => c.charCodeAt(0))])
  return new Uint8Array([
    // header: it is an answer, with one record
    0,
    0,
    0x84,
    0,
    0,
    0,
    0,
    1,
    0,
    0,
    0,
    0,
    ...encoded,
    0,
    0,
    A_RECORD,
    // internet class, and «throw away what you knew before»
    0x80,
    1,
    (seconds >>> 24) & 255,
    (seconds >>> 16) & 255,
    (seconds >>> 8) & 255,
    seconds & 255,
    0,
    4,
    ...address.split('.').map(Number)
  ])
}

/**
 * Builds a question «what is the address of this name?», as a computer asks it on the network.
 *
 * @param name The name to ask for, e.g. 'lume.local'.
 * @returns The packet to send.
 */
export function addressQuestion(name: string): Uint8Array {
  const encoded = name.split('.').flatMap((label) => [label.length, ...Array.from(label, (c) => c.charCodeAt(0))])
  return new Uint8Array([0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, ...encoded, 0, 0, A_RECORD, 0, 1])
}

/**
 * Reads an answer and says which address it gives for a name.
 *
 * @param packet The raw packet from the network.
 * @param name The name we are interested in.
 * @returns The IPv4 address in dotted form, or null if the packet does not give one for that name.
 */
export function addressInAnswer(packet: Uint8Array, name: string): string | null {
  if (packet.length < 12 || !(packet[2] & 0x80)) return null
  const questions = (packet[4] << 8) | packet[5]
  const answers = (packet[6] << 8) | packet[7]
  let offset = 12
  for (let i = 0; i < questions; i += 1) {
    const read = readName(packet, offset)
    if (!read) return null
    offset = read.dopo + 4
  }
  for (let i = 0; i < answers; i += 1) {
    const read = readName(packet, offset)
    if (!read || read.dopo + 10 > packet.length) return null
    const type = (packet[read.dopo] << 8) | packet[read.dopo + 1]
    const ttl =
      ((packet[read.dopo + 4] << 24) |
        (packet[read.dopo + 5] << 16) |
        (packet[read.dopo + 6] << 8) |
        packet[read.dopo + 7]) >>>
      0
    const length = (packet[read.dopo + 8] << 8) | packet[read.dopo + 9]
    const data = read.dopo + 10
    if (data + length > packet.length) return null
    // A record with no time left is a goodbye: the name is being given up, not held.
    if (read.nome === name.toLowerCase() && type === A_RECORD && length === 4 && ttl > 0)
      return Array.from(packet.subarray(data, data + 4)).join('.')
    offset = data + length
  }
  return null
}

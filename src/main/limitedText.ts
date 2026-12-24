// Reading an answer from the network without letting it fill the memory.

/**
 * Reads the body only up to the limit, so a huge answer cannot fill the memory.
 *
 * @param response - the answer of the address
 * @param max - the most bytes read
 * @param decode - turns the bytes into text; UTF-8 unless given
 * @returns the text, or null when it is larger than the limit
 */
export async function limitedText(
  response: Response,
  max: number,
  decode: (bytes: Buffer) => string = (bytes) => bytes.toString('utf8')
): Promise<string | null> {
  const declared = Number(response.headers.get('content-length'))
  if (Number.isFinite(declared) && declared > max) return null
  const reader = response.body?.getReader()
  if (!reader) return null
  const chunks: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    if (!value) continue
    size += value.byteLength
    // Stop before a huge answer is kept: the rest is never read.
    if (size > max) {
      await reader.cancel()
      return null
    }
    chunks.push(value)
  }
  return decode(Buffer.concat(chunks))
}

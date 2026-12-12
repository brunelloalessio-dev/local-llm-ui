/**
 * What a recording from the microphone needs to become a file the Mac can transcribe: the sound is
 * lowered to the rate of speech while it arrives, and in the end written as a WAV file.
 */

/**
 * Lowers the rate of a sound a block at a time, averaging the samples that fall on each new one.
 * It keeps its place between blocks, so the joins are not heard.
 *
 * @example new Downsampler(48000, 16000).push(block) // a third as many samples
 */
export class Downsampler {
  private sum = 0
  private count = 0
  private position = 0
  private readonly ratio: number

  /**
   * @param inRate - the rate the sound arrives at, in samples per second
   * @param outRate - the rate to keep it at
   */
  constructor(inRate: number, outRate: number) {
    this.ratio = inRate / outRate
  }

  /**
   * Takes the next block.
   *
   * @param block - samples between -1 and 1
   * @returns the same sound at the lower rate, as 16-bit integers
   */
  push(block: Float32Array): Int16Array {
    const out: number[] = []
    for (const sample of block) {
      this.sum += sample
      this.count += 1
      this.position += 1
      if (this.position >= this.ratio) {
        this.position -= this.ratio
        const mean = Math.max(-1, Math.min(1, this.sum / this.count))
        out.push(mean < 0 ? Math.round(mean * 0x8000) : Math.round(mean * 0x7fff))
        this.sum = 0
        this.count = 0
      }
    }
    return Int16Array.from(out)
  }
}

/**
 * Writes the samples as a mono WAV file of 16-bit sound.
 *
 * @param chunks - the blocks of samples, in order
 * @param rate - their rate in samples per second
 * @returns the bytes of the file
 */
export function encodeWav(chunks: Int16Array[], rate: number): Uint8Array<ArrayBuffer> {
  const samples = chunks.reduce((sum, chunk) => sum + chunk.length, 0)
  const bytes = new Uint8Array(44 + samples * 2)
  const view = new DataView(bytes.buffer)
  /** Writes a four-letter tag. */
  const tag = (at: number, text: string) =>
    [...text].forEach((letter, i) => view.setUint8(at + i, letter.charCodeAt(0)))
  tag(0, 'RIFF')
  view.setUint32(4, 36 + samples * 2, true)
  tag(8, 'WAVE')
  tag(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, rate, true)
  view.setUint32(28, rate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  tag(36, 'data')
  view.setUint32(40, samples * 2, true)
  let at = 44
  for (const chunk of chunks)
    for (const sample of chunk) {
      view.setInt16(at, sample, true)
      at += 2
    }
  return bytes
}

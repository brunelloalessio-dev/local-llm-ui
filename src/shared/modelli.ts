import type { ModelloConsigliato } from './types'

/** The models suggested at first start, with download weight and context size. */
const PICCOLO: ModelloConsigliato = { nome: 'gemma4:e2b-it-qat', peso: '4,3 GB', numCtx: 8192 }
const MEDIO: ModelloConsigliato = { nome: 'gemma4:12b-it-qat', peso: '7,2 GB', numCtx: 16384 }
const GRANDE: ModelloConsigliato = { nome: 'gemma4:26b-a4b-it-qat', peso: '16 GB', numCtx: 16384 }
const MASSIMO: ModelloConsigliato = { nome: 'gemma4:31b-it-qat', peso: '19 GB', numCtx: 16384 }

/**
 * Picks the model to suggest. Same rows as docs/modelli.md. The thresholds sit a little
 * below the sizes on sale, because Windows always reports somewhat less.
 *
 * @param computer RAM in GB, whether it is a Mac, and the video memory.
 * @returns The suggested model.
 * @example modelloConsigliato({ memoriaGb: 24, mac: true }).nome // 'gemma4:26b-a4b-it-qat'
 */
export function modelloConsigliato(computer: {
  memoriaGb: number
  mac: boolean
  /** Video card memory, when it can be read. */
  videoGb?: number | null
}): ModelloConsigliato {
  const { memoriaGb, mac, videoGb } = computer
  if (!mac) {
    if (videoGb && videoGb >= 5.5) return videoGb >= 19 ? GRANDE : videoGb >= 9.5 ? MEDIO : PICCOLO
    // Without a video card the processor does the work: a large model would be too slow.
    return memoriaGb >= 22 ? MEDIO : PICCOLO
  }
  if (memoriaGb >= 44) return MASSIMO
  if (memoriaGb >= 22) return GRANDE
  return memoriaGb >= 12 ? MEDIO : PICCOLO
}

/**
 * True if the model is among those listed. Ollama calls «name:latest» what is written
 * without a tag.
 *
 * @param modelli Names reported by Ollama.
 * @param nome Name looked for.
 */
export function installato(modelli: string[], nome: string): boolean {
  return modelli.some((modello) => modello === nome || modello === `${nome}:latest`)
}

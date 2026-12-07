import type { ModelloConsigliato } from './types'

const PICCOLO: ModelloConsigliato = { nome: 'gemma4:e2b-it-qat', peso: '4,3 GB', numCtx: 8192 }
const MEDIO: ModelloConsigliato = { nome: 'gemma4:12b-it-qat', peso: '7,2 GB', numCtx: 16384 }
const GRANDE: ModelloConsigliato = { nome: 'gemma4:26b-a4b-it-qat', peso: '16 GB', numCtx: 16384 }
const MASSIMO: ModelloConsigliato = { nome: 'gemma4:31b-it-qat', peso: '19 GB', numCtx: 16384 }

/**
 * Le stesse righe di docs/modelli.md. Le soglie stanno un po' sotto i tagli in
 * commercio, perché Windows dichiara sempre qualcosa in meno.
 */
export function modelloConsigliato(computer: {
  memoriaGb: number
  mac: boolean
  /** Memoria della scheda video, quando si riesce a leggerla. */
  videoGb?: number | null
}): ModelloConsigliato {
  const { memoriaGb, mac, videoGb } = computer
  if (!mac) {
    if (videoGb && videoGb >= 5.5) return videoGb >= 19 ? GRANDE : videoGb >= 9.5 ? MEDIO : PICCOLO
    // Senza scheda video lavora il processore: un modello grande sarebbe troppo lento.
    return memoriaGb >= 22 ? MEDIO : PICCOLO
  }
  if (memoriaGb >= 44) return MASSIMO
  if (memoriaGb >= 22) return GRANDE
  return memoriaGb >= 12 ? MEDIO : PICCOLO
}

/** Ollama chiama «nome:latest» ciò che si scrive senza etichetta. */
export function installato(modelli: string[], nome: string): boolean {
  return modelli.some((modello) => modello === nome || modello === `${nome}:latest`)
}

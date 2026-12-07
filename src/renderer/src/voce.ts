/** Legge ad alta voce. Sul telefono va spezzato: una frase lunga si interrompe. */

let giro = 0
let attivaId: string | null = null
const ascoltatori = new Set<() => void>()

function avvisa(): void {
  for (const fn of ascoltatori) fn()
}

export function inLettura(id: string): boolean {
  return attivaId === id
}

export function suLettura(fn: () => void): () => void {
  ascoltatori.add(fn)
  return () => ascoltatori.delete(fn)
}

export function fermaVoce(): void {
  giro += 1
  attivaId = null
  try {
    window.speechSynthesis?.cancel()
  } catch {
    /* il browser non ha la sintesi */
  }
  avvisa()
}

export function pulisciPerVoce(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)]\([^)]*\)/g, '$1')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[*_~>#|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function spezzaPerVoce(text: string): string[] {
  const parti = text.match(/[^.!?;:]+[.!?;:]?/g) || []
  const out: string[] = []
  let buf = ''
  const chiudi = () => {
    if (!buf) return
    out.push(buf)
    buf = ''
  }
  for (const parte of parti) {
    const pezzo = parte.trim()
    if (!pezzo) continue
    if (pezzo.length > 180) {
      chiudi()
      for (let i = 0; i < pezzo.length; i += 180) {
        const fetta = pezzo.slice(i, i + 180).trim()
        if (fetta) out.push(fetta)
      }
      continue
    }
    const unito = buf ? `${buf} ${pezzo}` : pezzo
    if (buf && unito.length > 180) {
      chiudi()
      buf = pezzo
    } else {
      buf = unito
    }
  }
  chiudi()
  return out.slice(0, 80)
}

export function leggiVoce(id: string, text: string): void {
  const synth = window.speechSynthesis
  if (!synth) return
  if (attivaId === id) {
    fermaVoce()
    return
  }
  const pezzi = spezzaPerVoce(pulisciPerVoce(text))
  if (pezzi.length === 0) return
  fermaVoce()
  const mio = giro
  attivaId = id
  avvisa()
  let i = 0
  const passo = () => {
    if (giro !== mio) return
    if (i >= pezzi.length) {
      attivaId = null
      avvisa()
      return
    }
    const frase = new SpeechSynthesisUtterance(pezzi[i])
    frase.lang = 'it-IT'
    const voce = synth.getVoices().find((item) => item.lang.toLowerCase().startsWith('it'))
    if (voce) frase.voice = voce
    frase.onend = () => {
      if (giro !== mio) return
      i += 1
      passo()
    }
    frase.onerror = () => {
      if (giro !== mio) return
      attivaId = null
      avvisa()
    }
    synth.speak(frase)
  }
  passo()
}

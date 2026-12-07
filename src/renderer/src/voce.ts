/** Legge ad alta voce. Su iPhone la frase va pronunciata nel tocco, senza annullare prima. */

const LIMITE = 140

let giro = 0
let attivaId: string | null = null
const ascoltatori = new Set<() => void>()
const vive: SpeechSynthesisUtterance[] = []

function avvisa(): void {
  for (const fn of ascoltatori) fn()
}

function ios(): boolean {
  const ua = navigator.userAgent
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

function tieni(frase: SpeechSynthesisUtterance): void {
  vive.push(frase)
  if (vive.length > 12) vive.shift()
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
    if (pezzo.length > LIMITE) {
      chiudi()
      for (let i = 0; i < pezzo.length; i += LIMITE) {
        const fetta = pezzo.slice(i, i + LIMITE).trim()
        if (fetta) out.push(fetta)
      }
      continue
    }
    const unito = buf ? `${buf} ${pezzo}` : pezzo
    if (buf && unito.length > LIMITE) {
      chiudi()
      buf = pezzo
    } else {
      buf = unito
    }
  }
  chiudi()
  return out.slice(0, 80)
}

function voceItaliana(): SpeechSynthesisVoice | undefined {
  const synth = window.speechSynthesis
  if (!synth) return undefined
  const it = synth.getVoices().filter((item) => item.lang.toLowerCase().startsWith('it'))
  const locale = it.find((item) => item.localService)
  if (ios()) return locale
  return locale || it[0]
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
  const gia = attivaId !== null
  giro += 1
  const mio = giro
  attivaId = id
  avvisa()
  let passo = 0

  const lancia = () => {
    if (giro !== mio) return
    if (passo >= pezzi.length) {
      attivaId = null
      avvisa()
      return
    }
    const indice = passo
    const frase = new SpeechSynthesisUtterance(pezzi[indice])
    frase.lang = 'it-IT'
    frase.rate = 1
    frase.pitch = 1
    frase.volume = 1
    const voce = voceItaliana()
    if (voce) frase.voice = voce
    tieni(frase)
    passo += 1
    let chiuso = false
    let timer = 0
    const avanti = () => {
      if (chiuso || giro !== mio) return
      chiuso = true
      window.clearInterval(timer)
      lancia()
    }
    frase.onend = avanti
    frase.onerror = (evento) => {
      const codice = (evento as SpeechSynthesisErrorEvent).error
      if (codice === 'canceled' || codice === 'interrupted') return
      if (giro !== mio) return
      chiuso = true
      window.clearInterval(timer)
      attivaId = null
      avvisa()
    }
    const nato = Date.now()
    let ultimoSblocco = nato
    let sentito = false
    frase.onstart = () => {
      sentito = true
    }
    timer = window.setInterval(() => {
      if (giro !== mio || chiuso) {
        window.clearInterval(timer)
        return
      }
      if (synth.speaking || synth.pending) sentito = true
      if (synth.paused) synth.resume()
      else if (ios() && synth.speaking && Date.now() - ultimoSblocco > 10000) {
        ultimoSblocco = Date.now()
        synth.pause()
        synth.resume()
      }
      const fermo = !synth.speaking && !synth.pending && Date.now() - nato > 1200
      if (!fermo) return
      if (!sentito && indice === 0) {
        chiuso = true
        window.clearInterval(timer)
        attivaId = null
        avvisa()
        return
      }
      avanti()
    }, 400)
    synth.speak(frase)
    synth.resume()
  }

  if (gia) {
    try {
      synth.cancel()
    } catch {
      /* niente in coda */
    }
    window.setTimeout(lancia, 80)
    return
  }
  lancia()
}

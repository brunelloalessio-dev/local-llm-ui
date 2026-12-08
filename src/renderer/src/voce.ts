/**
 * Reads answers aloud with the speech synthesis of the browser.
 * ! On iPhone the sentence must be spoken inside the tap, without cancelling first.
 */

/** Longest piece spoken at once, in characters: browsers cut off or stall on long ones. */
const LIMITE = 140

// `giro` grows at every start or stop, so callbacks of an older reading know they are stale.
// `attivaId` is the message being read, `vive` holds on to the last utterances.
let giro = 0
let attivaId: string | null = null
const ascoltatori = new Set<() => void>()
const vive: SpeechSynthesisUtterance[] = []

/** Tells every subscriber that what is being read has changed. */
function avvisa(): void {
  for (const fn of ascoltatori) fn()
}

/**
 * Recognises iPhone and iPad, also an iPad that presents itself as a Mac but has a touch screen.
 *
 * @returns True on iOS and iPadOS.
 */
function ios(): boolean {
  const ua = navigator.userAgent
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

/**
 * Keeps a reference to an utterance: if it gets garbage collected, its events may never fire.
 *
 * @param frase The utterance about to be spoken.
 */
function tieni(frase: SpeechSynthesisUtterance): void {
  vive.push(frase)
  if (vive.length > 12) vive.shift()
}

/**
 * Says whether a given message is being read now.
 *
 * @param id Message identifier.
 * @returns True while that message is being read.
 */
export function inLettura(id: string): boolean {
  return attivaId === id
}

/**
 * Subscribes to the start and end of a reading.
 *
 * @param fn Called at every change.
 * @returns The function that unsubscribes.
 */
export function suLettura(fn: () => void): () => void {
  ascoltatori.add(fn)
  return () => ascoltatori.delete(fn)
}

/** Stops whatever is being read, if anything. */
export function fermaVoce(): void {
  giro += 1
  attivaId = null
  try {
    window.speechSynthesis?.cancel()
  } catch {
    /* the browser has no speech synthesis */
  }
  avvisa()
}

/**
 * Removes from an answer what makes no sense aloud: code blocks, images, addresses and Markdown signs.
 * Links keep their text.
 *
 * @param text Markdown of the answer.
 * @returns Plain text on a single line.
 * @example pulisciPerVoce('**Hi** [there](https://x.y)') // 'Hi there'
 */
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

/**
 * Splits a text into pieces of at most `LIMITE` characters, breaking at punctuation where possible.
 *
 * @param text Plain text, already cleaned up.
 * @returns At most 80 pieces: the rest of a very long answer is not read.
 */
export function spezzaPerVoce(text: string): string[] {
  const parti = text.match(/[^.!?;:]+[.!?;:]?/g) || []
  const out: string[] = []
  let buf = ''
  /** Moves what has been gathered so far to the output. */
  const chiudi = () => {
    if (!buf) return
    out.push(buf)
    buf = ''
  }
  for (const parte of parti) {
    const pezzo = parte.trim()
    if (!pezzo) continue
    // A sentence too long by itself is sliced, even in the middle of a word.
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

/**
 * Picks an Italian voice, preferring one installed on the device.
 *
 * @returns The voice, or undefined to leave the choice to the browser. On iOS only local voices are used.
 */
function voceItaliana(): SpeechSynthesisVoice | undefined {
  const synth = window.speechSynthesis
  if (!synth) return undefined
  const it = synth.getVoices().filter((item) => item.lang.toLowerCase().startsWith('it'))
  const locale = it.find((item) => item.localService)
  if (ios()) return locale
  return locale || it[0]
}

/**
 * Reads a message aloud, one piece after another. Called on the message already being read, it stops.
 *
 * @param id Message identifier, used by the buttons to show what is playing.
 * @param text Markdown of the message.
 */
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

  /** Speaks the next piece, and itself again when that one is over. */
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
    /** Goes on to the next piece, only once even if both the event and the timer ask. */
    const avanti = () => {
      if (chiuso || giro !== mio) return
      chiuso = true
      window.clearInterval(timer)
      lancia()
    }
    frase.onend = avanti
    frase.onerror = (evento) => {
      const codice = (evento as SpeechSynthesisErrorEvent).error
      // These two arrive when we stop the voice ourselves: not a failure.
      if (codice === 'canceled' || codice === 'interrupted') return
      if (giro !== mio) return
      chiuso = true
      window.clearInterval(timer)
      attivaId = null
      avvisa()
    }
    // ! Browsers do not always fire the events: this timer watches the engine, wakes it if it paused
    // (iOS also needs a nudge every 10 seconds) and moves on when it has gone silent.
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
      // The first piece never started: speech is blocked, so give up instead of running through all of them.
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

  // Cancel only when something is playing (see the top of the file), then give the browser a moment.
  if (gia) {
    try {
      synth.cancel()
    } catch {
      /* nothing queued */
    }
    window.setTimeout(lancia, 80)
    return
  }
  lancia()
}

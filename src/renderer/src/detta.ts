/** Dictation with the speech recognition of the browser. On Chromium the voice may leave the computer. */
import type { Testi } from '../../shared/lingue/index'

// The parts of the Web Speech API used here: TypeScript does not ship these types.
type Frase = { transcript: string }
type Risultato = ArrayLike<Frase> & { isFinal: boolean }
type Evento = { resultIndex: number; results: ArrayLike<Risultato> }
type Errore = { error: string }

type Riconoscimento = {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: Evento) => void) | null
  onerror: ((event: Errore) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}

/**
 * Finds speech recognition, which some browsers only offer with the `webkit` prefix.
 *
 * @returns The constructor, or null if the browser has none.
 */
function costruttore(): (new () => Riconoscimento) | null {
  const w = window as Window & {
    SpeechRecognition?: new () => Riconoscimento
    webkitSpeechRecognition?: new () => Riconoscimento
  }
  return w.SpeechRecognition || w.webkitSpeechRecognition || null
}

/**
 * Says whether this browser can take dictation at all.
 *
 * @returns True if speech recognition exists. It may still fail once started.
 */
export function dettaturaDisponibile(): boolean {
  return costruttore() !== null
}

/**
 * Starts listening and reports the words as they come.
 *
 * @param onFrase Called with everything said since the start, not only the last words.
 * @param onFine Called once when listening ends, with a message if something went wrong.
 * @param testi Language code and error messages.
 * @returns The function that stops listening.
 * @example const stop = avviaDettatura(setDraft, showError, testi.dettatura)
 */
export function avviaDettatura(
  onFrase: (testo: string) => void,
  onFine: (errore?: string) => void,
  testi: Testi['dettatura']
): () => void {
  const Crea = costruttore()
  if (!Crea) {
    onFine(testi.assente)
    return () => undefined
  }
  const voce = new Crea()
  voce.lang = testi.codice
  voce.continuous = true
  voce.interimResults = true
  let chiusa = false
  /** Reports the end only once: after an error the browser also fires `onend`. */
  const chiudi = (errore?: string) => {
    if (chiusa) return
    chiusa = true
    onFine(errore)
  }
  voce.onresult = (event) => {
    let testo = ''
    for (let i = 0; i < event.results.length; i += 1) {
      testo += event.results[i][0]?.transcript || ''
    }
    onFrase(testo)
  }
  voce.onerror = (event) => {
    // Stopped on purpose or nothing said: not worth a message.
    if (event.error === 'aborted' || event.error === 'no-speech') {
      chiudi()
      return
    }
    if (event.error === 'not-allowed') {
      chiudi(testi.bloccato)
      return
    }
    // The Electron window on a Mac has no recognition service: it always stops here, so suggest the system dictation.
    if (event.error === 'network' && navigator.userAgent.includes('Electron')) {
      chiudi(/Windows/.test(navigator.userAgent) ? testi.usaWindows : testi.usaMac)
      return
    }
    chiudi(testi.nonPartita)
  }
  voce.onend = () => chiudi()
  try {
    voce.start()
  } catch {
    chiudi(testi.nonPartita)
    return () => undefined
  }
  return () => {
    try {
      voce.stop()
    } catch {
      chiudi()
    }
  }
}

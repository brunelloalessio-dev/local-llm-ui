/** Dictation with the speech recognition of the browser. On Chromium the voice may leave the computer. */
import type { Testi } from '../../shared/lingue/index'

// The parts of the Web Speech API used here: TypeScript does not ship these types.
type Phrase = { transcript: string }
type Result = ArrayLike<Phrase> & { isFinal: boolean }
type ResultEvent = { resultIndex: number; results: ArrayLike<Result> }
type RecognitionError = { error: string }

type Recognition = {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: ResultEvent) => void) | null
  onerror: ((event: RecognitionError) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}

/**
 * Finds speech recognition, which some browsers only offer with the `webkit` prefix.
 *
 * @returns The constructor, or null if the browser has none.
 */
function recognitionClass(): (new () => Recognition) | null {
  const w = window as Window & {
    SpeechRecognition?: new () => Recognition
    webkitSpeechRecognition?: new () => Recognition
  }
  return w.SpeechRecognition || w.webkitSpeechRecognition || null
}

/**
 * Whether dictation can work where the page runs.
 * In a browser the page is served over plain http: the microphone needs a secure address, so the button
 * stays, says «coming soon» and waits for the secure address (plan, theme D). Without any recognition
 * at all the button would never work: it is hidden.
 *
 * @returns `ready` it can start, `soon` it will work once the address is secure, `none` it cannot work here
 */
export function dictationState(): 'ready' | 'soon' | 'none' {
  if (window.lume.voice) return 'ready'
  if (!recognitionClass()) return window.lume.kind === 'remote' ? 'none' : 'ready'
  return window.lume.kind === 'remote' && !window.isSecureContext ? 'soon' : 'ready'
}

/**
 * Starts listening and reports the words as they come.
 *
 * @param onText Called with everything said since the start, not only the last words.
 * @param onEnd Called once when listening ends, with a message if something went wrong.
 * @param texts Language code and error messages.
 * @returns The function that stops listening.
 * @example const stop = startDictation(setDraft, showError, testi.dettatura)
 */
export function startDictation(
  onText: (text: string) => void,
  onEnd: (error?: string) => void,
  texts: Testi['dettatura']
): () => void {
  const apple = window.lume.voice
  if (!apple) return startBrowserDictation(onText, onEnd, texts)
  // Apple's recognition first (Mac, offline); if it cannot start, the browser's takes over silently.
  let stopped = false
  /** Stops the current dictation; replaced while one is running. */
  let stopNow: () => void = () => {
    stopped = true
  }
  void apple
    .start(texts.codice, onText, () => onEnd())
    .catch(() => false)
    .then((started) => {
      if (stopped && started) apple.stop()
      else if (!started && !stopped) stopNow = startBrowserDictation(onText, onEnd, texts)
      else if (started) stopNow = () => apple.stop()
    })
  return () => stopNow()
}

/**
 * The browser's own recognition, used where Apple's is not there.
 *
 * @param onText Called with everything said since the start.
 * @param onEnd Called once when listening ends, with a message if something went wrong.
 * @param texts Language code and error messages.
 * @returns The function that stops listening.
 */
function startBrowserDictation(
  onText: (text: string) => void,
  onEnd: (error?: string) => void,
  texts: Testi['dettatura']
): () => void {
  const Create = recognitionClass()
  if (!Create) {
    onEnd(texts.assente)
    return () => undefined
  }
  const recognition = new Create()
  recognition.lang = texts.codice
  recognition.continuous = true
  recognition.interimResults = true
  let closed = false
  /** Reports the end only once: after an error the browser also fires `onend`. */
  const close = (error?: string) => {
    if (closed) return
    closed = true
    onEnd(error)
  }
  recognition.onresult = (event) => {
    let text = ''
    for (let i = 0; i < event.results.length; i += 1) {
      text += event.results[i][0]?.transcript || ''
    }
    onText(text)
  }
  recognition.onerror = (event) => {
    // Stopped on purpose or nothing said: not worth a message.
    if (event.error === 'aborted' || event.error === 'no-speech') {
      close()
      return
    }
    if (event.error === 'not-allowed') {
      close(texts.bloccato)
      return
    }
    // The Electron window on a Mac has no recognition service: it always stops here, so suggest the system dictation.
    if (event.error === 'network' && navigator.userAgent.includes('Electron')) {
      close(/Windows/.test(navigator.userAgent) ? texts.usaWindows : texts.usaMac)
      return
    }
    close(texts.nonPartita)
  }
  recognition.onend = () => close()
  try {
    recognition.start()
  } catch {
    close(texts.nonPartita)
    return () => undefined
  }
  return () => {
    try {
      recognition.stop()
    } catch {
      close()
    }
  }
}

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
 * Says whether this browser can take dictation at all.
 *
 * @returns True if speech recognition exists. It may still fail once started.
 */
export function dictationAvailable(): boolean {
  return recognitionClass() !== null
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

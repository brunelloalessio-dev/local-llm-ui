/**
 * Reads answers aloud: in the computer's window with Piper when it is installed, otherwise with the
 * speech synthesis of the browser.
 * ! On iPhone the sentence must be spoken inside the tap, without cancelling first.
 */
import type { Lingua } from '../../shared/lingue/index'
import { SPEECH_PIECE_MAX, SPEECH_PIECES_MAX } from '../../shared/limits'

/** Longest piece spoken at once, in characters: browsers cut off or stall on long ones. */
const LIMIT = 140

// `turn` grows at every start or stop, so callbacks of an older reading know they are stale.
// `activeId` is the message being read, `alive` holds on to the last utterances.
let turn = 0
let activeId: string | null = null
const listeners = new Set<() => void>()
const alive: SpeechSynthesisUtterance[] = []
/** The code the speech engine wants for each language. */
const SPEECH_CODES: Record<Lingua, string> = { it: 'it-IT', en: 'en-US' }

/** Tells every subscriber that what is being read has changed. */
function notify(): void {
  for (const fn of listeners) fn()
}

/**
 * Recognises iPhone and iPad, also an iPad that presents itself as a Mac but has a touch screen.
 *
 * @returns True on iOS and iPadOS.
 */
function isIos(): boolean {
  const ua = navigator.userAgent
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

/**
 * Keeps a reference to an utterance: if it gets garbage collected, its events may never fire.
 *
 * @param utterance The utterance about to be spoken.
 */
function keepAlive(utterance: SpeechSynthesisUtterance): void {
  alive.push(utterance)
  if (alive.length > 12) alive.shift()
}

/**
 * Says whether a given message is being read now.
 *
 * @param id Message identifier.
 * @returns True while that message is being read.
 */
export function isReading(id: string): boolean {
  return activeId === id
}

/**
 * Subscribes to the start and end of a reading.
 *
 * @param fn Called at every change.
 * @returns The function that unsubscribes.
 */
export function onReadingChange(fn: () => void): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

/** Stops whatever is being read, if anything. */
export function stopReading(): void {
  turn += 1
  activeId = null
  try {
    window.speechSynthesis?.cancel()
  } catch {
    /* the browser has no speech synthesis */
  }
  void window.lume?.voce?.ferma()
  notify()
}

/**
 * Removes from an answer what makes no sense aloud: code blocks, images, addresses and Markdown signs.
 * Links keep their text.
 *
 * @param text Markdown of the answer.
 * @returns Plain text on a single line.
 * @example cleanForSpeech('**Hi** [there](https://x.y)') // 'Hi there'
 */
function cleanForSpeech(text: string): string {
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
 * @param limit Longest piece, in characters.
 * @returns At most 80 pieces: the rest of a very long answer is not read.
 */
function splitForSpeech(text: string, limit = LIMIT): string[] {
  const parts = text.match(/[^.!?;:]+[.!?;:]?/g) || []
  const out: string[] = []
  let buf = ''
  /** Moves what has been gathered so far to the output. */
  const flush = () => {
    if (!buf) return
    out.push(buf)
    buf = ''
  }
  for (const part of parts) {
    const piece = part.trim()
    if (!piece) continue
    // A sentence too long by itself is sliced, even in the middle of a word.
    if (piece.length > limit) {
      flush()
      for (let i = 0; i < piece.length; i += limit) {
        const slice = piece.slice(i, i + limit).trim()
        if (slice) out.push(slice)
      }
      continue
    }
    const joined = buf ? `${buf} ${piece}` : piece
    if (buf && joined.length > limit) {
      flush()
      buf = piece
    } else {
      buf = joined
    }
  }
  flush()
  return out.slice(0, SPEECH_PIECES_MAX)
}

/**
 * Picks a voice of that language, preferring one installed on the device.
 *
 * @param language Language of the screen.
 * @returns The voice, or undefined to leave the choice to the browser. On iOS only local voices are used.
 */
function voiceFor(language: Lingua): SpeechSynthesisVoice | undefined {
  const synth = window.speechSynthesis
  if (!synth) return undefined
  const voices = synth.getVoices().filter((item) => item.lang.toLowerCase().startsWith(language))
  const local = voices.find((item) => item.localService)
  if (isIos()) return local
  return local || voices[0]
}

/** Whether the browser knows voices for a language, and all of them are on the internet. */
function onlyOnline(language: Lingua): boolean {
  const voices = window.speechSynthesis.getVoices().filter((item) => item.lang.toLowerCase().startsWith(language))
  return voices.length > 0 && !voices.some((item) => item.localService)
}

/** What to read: its pieces, how fast, and who wants to know where the voice is. */
export type SpokenPieces = {
  /** Names the reading, for `isReading`. */
  id: string
  pieces: string[]
  language: Lingua
  /** 1 when missing: the voice as it is. */
  speed?: number
  /** Only with a voice of this device: some browsers send the words to a voice on the internet. */
  localOnly?: boolean
  /** Hears which piece begins. */
  onPiece?: (index: number) => void
  /** The last piece was said. Not called when the reading is stopped, or replaced by another. */
  onEnd?: () => void
  /** There is no voice that can read this. */
  onSilent?: () => void
}

/**
 * One reading of the browser's voice: what it says, a piece at a time, each with its place among those asked, and
 * which comes next. `mine` is the turn that owns it.
 */
type Reading = {
  mine: number
  said: { text: string; index: number }[]
  asked: SpokenPieces
  synth: SpeechSynthesis
  step: number
}

/** The last piece was said: nothing is being read, unless who asked goes on with something else. */
function finish(asked: SpokenPieces): void {
  activeId = null
  asked.onEnd?.()
  notify()
}

/**
 * Speaks the next piece of a reading, and itself again when that one is over.
 *
 * @param reading the reading, advanced in place
 */
function speakNext(reading: Reading): void {
  if (turn !== reading.mine) return
  if (reading.step >= reading.said.length) return finish(reading.asked)
  const index = reading.step
  const piece = reading.said[index]
  // A long piece is said in parts: only the first one is news.
  if (reading.said[index - 1]?.index !== piece.index) reading.asked.onPiece?.(piece.index)
  // ! Who listens may have stopped the reading, or started another.
  if (turn !== reading.mine) return
  const utterance = new SpeechSynthesisUtterance(piece.text)
  utterance.lang = SPEECH_CODES[reading.asked.language]
  utterance.rate = reading.asked.speed ?? 1
  utterance.pitch = 1
  utterance.volume = 1
  const voice = voiceFor(reading.asked.language)
  if (voice) utterance.voice = voice
  keepAlive(utterance)
  reading.step += 1
  followUtterance(utterance, reading, index)
}

/**
 * Speaks one piece and, when it ends or the engine goes silent, the next.
 * ! Browsers do not always fire the speech events: the timer watches the engine, wakes it if it
 * paused (iOS also needs a nudge every 10 seconds) and moves on when it has gone silent.
 *
 * @param utterance the piece, already configured
 * @param reading the reading it belongs to
 * @param index which piece this is, so the first one can give up if it never starts
 */
function followUtterance(utterance: SpeechSynthesisUtterance, reading: Reading, index: number): void {
  const { synth, mine } = reading
  let done = false
  let timer = 0
  /** Goes on to the next piece, only once even if both the event and the timer ask. */
  const advance = () => {
    if (done || turn !== mine) return
    done = true
    window.clearInterval(timer)
    speakNext(reading)
  }
  utterance.onend = advance
  utterance.onerror = (event) => {
    const code = (event as SpeechSynthesisErrorEvent).error
    // These two arrive when we stop the voice ourselves: not a failure.
    if (code === 'canceled' || code === 'interrupted') return
    if (turn !== mine) return
    done = true
    window.clearInterval(timer)
    activeId = null
    notify()
  }
  const born = Date.now()
  let lastNudge = born
  let heard = false
  utterance.onstart = () => {
    heard = true
  }
  timer = window.setInterval(() => {
    if (turn !== mine || done) {
      window.clearInterval(timer)
      return
    }
    if (synth.speaking || synth.pending) heard = true
    if (synth.paused) synth.resume()
    else if (isIos() && synth.speaking && Date.now() - lastNudge > 10000) {
      lastNudge = Date.now()
      synth.pause()
      synth.resume()
    }
    const silent = !synth.speaking && !synth.pending && Date.now() - born > 1200
    if (!silent) return
    // The first piece never started: speech is blocked, so give up instead of running through all of them.
    if (!heard && index === 0) {
      done = true
      window.clearInterval(timer)
      activeId = null
      notify()
      return
    }
    advance()
  }, 400)
  synth.speak(utterance)
  synth.resume()
}

/**
 * Reads a message aloud, one piece after another. Called on the message already being read, it stops.
 *
 * @param id Message identifier, used by the buttons to show what is playing.
 * @param text Markdown of the message.
 * @param language Language of the screen, which picks the voice.
 */
export function readAloud(id: string, text: string, language: Lingua): void {
  if (activeId === id) {
    stopReading()
    return
  }
  readPieces({ id, pieces: splitForSpeech(cleanForSpeech(text), SPEECH_PIECE_MAX), language })
}

/** The same words without what makes no sense aloud; a piece made only of that stays, to keep its place. */
export const spokenWords = (text: string): string => cleanForSpeech(text) || text

/**
 * Reads some pieces aloud, in order: with Piper on the computer when it is installed, otherwise with the voice of the
 * browser. A reading already going is replaced.
 *
 * @param asked - the pieces, at most `SPEECH_PIECES_MAX`, each at most `SPEECH_PIECE_MAX` letters
 */
export function readPieces(asked: SpokenPieces): void {
  if (asked.pieces.length === 0) return
  const voice = window.lume?.voce
  if (voice) readWithPiper(asked, voice)
  else readWithBrowser(asked)
}

/**
 * Reads with Piper on the computer; when Piper is not installed, with the browser's voice instead.
 *
 * @param asked - what to read
 * @param voice - the window's bridge to Piper
 */
function readWithPiper(asked: SpokenPieces, voice: NonNullable<typeof window.lume.voce>): void {
  window.speechSynthesis?.cancel()
  turn += 1
  const mine = turn
  activeId = asked.id
  notify()
  const stopHearing = voice.pezzo((of, index) => {
    if (of === mine && turn === mine) asked.onPiece?.(index)
  })
  void voice
    .leggi(asked.pieces, asked.language, { speed: asked.speed ?? 1, turn: mine })
    .catch(() => false)
    .then((read) => {
      stopHearing()
      if (turn !== mine) return
      if (read) return finish(asked)
      activeId = null
      readWithBrowser(asked)
    })
}

/**
 * Reads with the speech synthesis of the browser, one piece after another.
 *
 * @param asked - what to read
 */
function readWithBrowser(asked: SpokenPieces): void {
  const synth = window.speechSynthesis
  // Some browsers have the voice by name only, and nothing to make it speak.
  if (!synth || !window.SpeechSynthesisUtterance || (asked.localOnly && onlyOnline(asked.language))) {
    // Piper was tried first, and whoever listens thinks it is speaking.
    notify()
    asked.onSilent?.()
    return
  }
  const said = asked.pieces.flatMap((piece, index) => splitForSpeech(piece).map((text) => ({ text, index })))
  if (said.length === 0) return
  const wasReading = activeId !== null
  turn += 1
  const reading: Reading = { mine: turn, said, asked, synth, step: 0 }
  activeId = asked.id
  notify()

  // Cancel only when something is playing (see the top of the file), then give the browser a moment.
  if (wasReading) {
    try {
      synth.cancel()
    } catch {
      /* nothing queued */
    }
    window.setTimeout(() => speakNext(reading), 80)
    return
  }
  speakNext(reading)
}

// Listening to the document on screen: where the voice is, and what the bar under it does.
import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { SPEECH_PIECES_MAX } from '../../../../shared/limits'
import {
  languageOfText,
  LISTEN_SPEEDS,
  listenKey,
  readPlaces,
  sentencesOf,
  sentenceWith,
  withPlace,
  type SelectedWords,
  type Sentence
} from '../../../../shared/listen'
import type { Lingua } from '../../../../shared/lingue/index'
import { useLanguage } from '../../language'
import { isReading, onReadingChange, readPieces, spokenWords, stopReading } from '../../readAloud'

/** Where this device got to in each document, and the speed it listens at. */
const PLACES = 'lume-listen'
const SPEED = 'lume-listen-speed'

/** Reads something this device kept; null when the browser does not let it. */
function saved(name: string): string | null {
  try {
    return localStorage.getItem(name)
  } catch {
    return null
  }
}

/** Keeps something on this device. ! A full or closed storage must not stop the voice. */
function save(name: string, value: string): void {
  try {
    localStorage.setItem(name, value)
  } catch {
    /* it starts from the beginning the next time */
  }
}

/** The sentence this device got to in a document, if it was ever listened to. */
const keptPlace = (key: string) => readPlaces(saved(PLACES)).find((place) => place.key === key)?.at

/** Keeps the sentence this device got to; null forgets it. */
const keepPlace = (key: string, at: number | null) =>
  save(PLACES, JSON.stringify(withPlace(readPlaces(saved(PLACES)), key, at)))

/** Where to begin: from the place kept, otherwise from the page on screen. */
function firstPlace(all: Sentence[], kept: number | undefined, seen: number | undefined): number {
  const here = all.findIndex(({ page }) => page !== null && page >= (seen ?? 0))
  return Math.min(kept ?? Math.max(here, 0), all.length - 1)
}

/** The speed of the voice, the same for every document of this device. */
function useSpeed() {
  const [speed, setSpeed] = useState(() => {
    const kept = Number(saved(SPEED))
    return LISTEN_SPEEDS.find((known) => known === kept) ?? 1
  })
  const change = (next: typeof speed) => {
    setSpeed(next)
    save(SPEED, String(next))
  }
  return [speed, change] as const
}

/** A document being read: its sentences, the voice, and who follows it. */
type DocumentReading = {
  id: string
  all: Sentence[]
  speed: number
  language: Lingua
  /** Hears each sentence as it begins; past the last one, the document is over. */
  goTo: (place: number) => void
  /** No voice can read it. */
  onSilent: () => void
}

/** Reads a document from a sentence on, some sentences at a time. */
function readFrom(reading: DocumentReading, from: number): void {
  const { id, all, speed, language, goTo, onSilent } = reading
  const pieces = all.slice(from, from + SPEECH_PIECES_MAX).map(({ text }) => spokenWords(text))
  const next = from + pieces.length
  readPieces({
    id,
    pieces,
    language,
    speed,
    localOnly: true,
    onSilent,
    onPiece: (index) => goTo(from + index),
    onEnd: () => (next < all.length ? readFrom(reading, next) : goTo(next))
  })
}

/**
 * The voice of one document: whether it is speaking, whether no voice can, and what makes it read.
 *
 * @param id - names its readings
 * @returns `called` grows each time the voice is called: the page goes back to it, also when it was turned by hand
 */
function useVoice(id: string) {
  const playing = useSyncExternalStore(onReadingChange, () => isReading(id))
  const [silent, setSilent] = useState(false)
  const [called, setCalled] = useState(0)
  // Leaving the document stops its voice, never the one of an answer.
  useEffect(
    () => () => {
      if (isReading(id)) stopReading()
    },
    [id]
  )
  const call = () => setCalled((times) => times + 1)
  return {
    playing,
    silent,
    called,
    call,
    speak: (reading: Omit<DocumentReading, 'id' | 'onSilent'>, from: number) => {
      call()
      setSilent(false)
      readFrom({ ...reading, id, onSilent: () => setSilent(true) }, from)
    }
  }
}

/** The document listened to: its name, the text Fioca read, whether that is only a part of it, and the page it opens at. */
export type HeardDocument = { name: string; text: string; cut?: boolean; page?: number | null }

/**
 * The voice on a document. The place is kept at every sentence, so closing the viewer, or Fioca, loses nothing.
 *
 * @param doc - the document, or null when there is nothing to listen to
 * @returns the sentences, where the voice is, and the commands; null without a document
 */
export function useListening(doc: HeardDocument | null) {
  const { lingua } = useLanguage()
  const key = doc ? listenKey(doc.name, doc.text) : ''
  const id = `listen:${key}`
  const [open, setOpen] = useState(false)
  const [sentences, setSentences] = useState<Sentence[]>([])
  const [at, setAt] = useState(0)
  const [speed, setSpeed] = useSpeed()
  const { playing, silent, called, call, speak } = useVoice(id)
  // Read again each time the button is drawn: the place changes while the bar is open.
  const resumes = !open && keptPlace(key) !== undefined
  /** The page on screen, to begin from there the first time. */
  const seen = useRef<number | undefined>(undefined)

  if (!doc) return null

  /** Goes to a sentence and keeps the place. Past the last one the document is over, and its place is forgotten. */
  const goTo = (place: number, all: Sentence[]) => {
    const over = place >= all.length
    setAt(over ? 0 : place)
    keepPlace(key, over ? null : place)
  }

  /** Reads from a sentence on. */
  const read = (from: number, all: Sentence[], pace: number) =>
    speak({ all, speed: pace, language: languageOfText(doc.text, lingua), goTo: (place) => goTo(place, all) }, from)

  /** The sentences: made only once somebody listens, since a book has thousands. */
  const prepared = () => {
    if (sentences.length) return sentences
    const all = sentencesOf(doc.text, languageOfText(doc.text, lingua))
    setSentences(all)
    return all
  }

  /** ! Called inside the click: an iPhone speaks only there. */
  const start = (from: number, all: Sentence[]) => {
    setOpen(true)
    goTo(from, all)
    read(from, all, speed)
  }

  return {
    open,
    sentences,
    at,
    playing,
    speed,
    silent,
    resumes,
    called,
    /** Its parts are chapters, not pages. */
    book: /\.epub$/i.test(doc.name),
    /** Only a part of the document was read. */
    cut: Boolean(doc.cut),
    /** Says which page is on screen. */
    look: (page: number) => void (seen.current = page),
    /** Begins, or goes on from where this device got to. */
    begin: () => {
      const all = prepared()
      if (!all.length) return
      start(firstPlace(all, keptPlace(key), seen.current ?? doc.page ?? undefined), all)
    },
    /** Begins from some words selected in the document. */
    beginAt: (from: SelectedWords) => {
      const all = prepared()
      const place = sentenceWith(all, from)
      if (place >= 0) start(place, all)
    },
    toggle: () => (playing ? stopReading() : read(at, sentences, speed)),
    /** One sentence back or forward; the voice follows only if it was speaking. */
    step: (by: 1 | -1) => {
      const place = Math.min(Math.max(at + by, 0), sentences.length - 1)
      goTo(place, sentences)
      call()
      if (playing) read(place, sentences, speed)
    },
    /** The next speed: the sentence starts again with it. */
    nextSpeed: () => {
      const next = LISTEN_SPEEDS[(LISTEN_SPEEDS.indexOf(speed) + 1) % LISTEN_SPEEDS.length]
      setSpeed(next)
      if (playing) read(at, sentences, next)
    },
    close: () => {
      if (playing) stopReading()
      setOpen(false)
    }
  }
}

/** The voice on the document on screen; null where nothing can be listened to. */
export const ListeningContext = createContext<ReturnType<typeof useListening>>(null)

/** @returns the voice on the document around this component, or null */
export const useListeningHere = () => useContext(ListeningContext)

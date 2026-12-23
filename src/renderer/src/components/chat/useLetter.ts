// The letter of a card: as the model wrote it, checked against the chat, with what the person corrected on top.
import { useEffect, useMemo, useState } from 'react'
import { cancelDeadline } from '../../../../shared/cancelBy'
import { checkLetter, isCancellation, letterGaps, parseLetter, placeOf, type Letter } from '../../../../shared/letter'
import type { TraceName } from '../../../../shared/traceName'
import { useReadyFrame } from '../../app/appFrame'
import { useLanguage } from '../../language'
import { useOpenChat } from './conversation'

/** The steps that only count or compare: they bring in nothing the card cannot see. */
const COUNTS = new Set<TraceName>(['calcola', 'converti', 'calcola_data', 'controlla_formato', 'risolvi'])

/**
 * Everything the person wrote or attached in the open chat, with the notes and instructions the model also reads.
 *
 * @returns the text, the attached documents, and whether the model may know more than this: a photo, a search
 */
function useKnownWords() {
  const { conversation } = useOpenChat()
  const { settings } = useReadyFrame()
  return useMemo(() => {
    const messages = conversation?.messages ?? []
    const asked = messages.filter((message) => message.role === 'user')
    const documents = asked.flatMap((message) => message.documenti ?? (message.documento ? [message.documento] : []))
    const notes = settings.quaderni
      .filter(({ id }) => id === 'personale' || id === conversation?.quadernoId)
      .flatMap(({ nota, consegna }) => [nota, consegna ?? ''])
    return {
      documents,
      words: [...asked.map(({ content }) => content), ...documents.map(({ testo }) => testo), ...notes].join('\n'),
      loose:
        Boolean(conversation?.continuedFrom) ||
        messages.some(
          (message) => message.image || message.images?.length || message.traces?.some(({ name }) => !COUNTS.has(name))
        )
    }
  }, [conversation, settings.quaderni])
}

/**
 * The state of the card of a letter.
 *
 * @param code - the JSON of the letter
 * @param own - text whose numbers Fioca knows are right
 * @returns the letter as it stands, what is missing in it, the last day to send it and what changes it; null when
 * the block cannot be read
 */
export function useLetter(code: string, own = '') {
  const { lingua } = useLanguage()
  const { documents, words, loose } = useKnownWords()
  // Only what was corrected: until then the card shows what the answer says, also while it is being written.
  const [edits, setEdits] = useState<Partial<Letter>>({})
  const [kept, setKept] = useState<string | null>(null)
  useEffect(() => {
    void window.lume.sender?.read().then(setKept, () => undefined)
  }, [])

  const written = useMemo(() => {
    const parsed = parseLetter(code)
    return parsed && checkLetter(parsed, `${words}\n${kept ?? ''}\n${own}`, loose && !own)
  }, [code, words, kept, loose, own])
  const [today] = useState(() => new Date())
  if (!written) return null

  const day = (date: Date) => date.toLocaleDateString(lingua === 'it' ? 'it-IT' : 'en-GB', { dateStyle: 'long' })
  // The kept sender fills in for the same person; a letter for somebody else keeps the name asked in the chat.
  const name = (address: string) => address.split('\n')[0].trim().toLowerCase()
  const asked = written.letter.sender
  const sender = edits.sender ?? (kept && (!asked || name(asked) === name(kept)) ? kept : asked)
  const letter: Letter = { ...written.letter, date: day(today), ...edits, sender }
  letter.place = edits.place ?? placeOf(sender)

  const found = isCancellation(letter)
    ? documents.map(({ testo }) => cancelDeadline(testo)).filter((deadline) => deadline !== null)
    : []
  // Two contracts with a deadline each: which one the letter ends is not known.
  const [deadline] = found.length === 1 ? found : []
  return {
    letter,
    gaps: letterGaps(letter, written.missing.unsure),
    deadline: deadline && {
      past: deadline.by < new Date(today.getFullYear(), today.getMonth(), today.getDate()),
      by: day(deadline.by),
      expiry: day(deadline.expiry),
      notice: deadline.notice
    },
    change: (part: Partial<Letter>) => setEdits((old) => ({ ...old, ...part })),
    keptSender: kept,
    /** Told what is kept now. The words on the card stay as they are, also when it is forgotten. */
    setKept: (next: string | null) => {
      setEdits((old) => ({ ...old, sender: old.sender ?? sender }))
      setKept(next)
    }
  }
}

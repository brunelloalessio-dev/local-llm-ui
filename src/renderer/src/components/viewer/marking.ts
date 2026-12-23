// The marks put on the PDF on screen, and the copy that carries them.
import { createContext, useContext, useState, useSyncExternalStore } from 'react'
import { PDF_MARKS_MAX, PDF_NOTE_MAX } from '../../../../shared/limits'
import type { MarkColour, MarkedCopy, PdfMark, SeenBox } from '../../../../shared/pdfMarks'
import type { Attachment } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { newId } from '../../newId'
import { saveFile } from '../common/saveFile'

/** A mark on screen. */
export type OwnMark = PdfMark & { id: string }
/** The mark whose note is open: one of these, or a note that was already in the file. */
export type PickedMark = { id: string } | { inFile: string }
/** The document being marked: its place in the chat, and its bytes. */
export type MarkedDocument = { chatId: string; messageId: string; index: number; doc: Attachment; data: Uint8Array }

/**
 * The marks of every document opened since Fioca started. ! Kept here, not in the viewer: closing it by mistake must
 * not lose them. They are gone when Fioca closes, and the line under the page says they are still to be saved.
 */
const kept = new Map<string, OwnMark[]>()
const listeners = new Set<() => void>()
const NONE: OwnMark[] = []

/** Hears every change of the marks. */
const listen = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Whether two marks cover the same words. */
const samePlace = (one: SeenBox[], other: SeenBox[]) => JSON.stringify(one) === JSON.stringify(other)

/**
 * The marks of a document, and what changes them.
 *
 * @param open - the document, or null when its pages are not on screen
 * @returns the marks and their commands; null without pages
 */
export function useMarks(open: MarkedDocument | null) {
  const key = open ? `${open.chatId}/${open.messageId}/${open.index}` : ''
  const marks = useSyncExternalStore(listen, () => kept.get(key) ?? NONE)
  const [picked, pick] = useState<PickedMark | null>(null)
  // What the last save said, until a mark changes.
  const [saved, setSaved] = useState<MarkedCopy | 'saving' | null>(null)
  const words = useLanguage().testi.marks

  /** Replaces the marks, and tells who draws them. */
  const change = (next: OwnMark[]) => {
    kept.set(key, next)
    setSaved(null)
    for (const listener of listeners) listener()
  }

  /** Saves the copy: on the computer where the person says, elsewhere as a download. */
  const save = async () => {
    if (!open) return
    const plain = marks.map(({ page, colour, boxes, note }) => ({ page, colour, boxes, ...(note && { note }) }))
    setSaved('saving')
    /** ! A mark changed while the copy was written is not in it: «saved» would not be true. */
    const ended = (result: MarkedCopy) => setSaved(result.problem || (kept.get(key) ?? NONE) === marks ? result : null)
    const { originals } = window.lume
    try {
      if (originals) return ended(await originals.markedCopy(open.chatId, open.messageId, open.index, plain))
      const { markedCopy } = await import('../../../../shared/pdfMarkWrite')
      const name = `${open.doc.nome.replace(/\.pdf$/i, '')}-${words.suffix}.pdf`
      saveFile(await markedCopy(open.data, plain), 'application/pdf', name)
      ended({ savedAs: '' })
    } catch {
      ended({ problem: words.failed })
    }
  }

  if (!open) return null
  return {
    marks,
    picked,
    pick,
    saved,
    save,
    /**
     * Marks some lines. The same words marked again change colour.
     *
     * @returns the id of the mark, or null when there are too many
     */
    add: (page: number, boxes: SeenBox[], colour: MarkColour): string | null => {
      const same = marks.find((mark) => mark.page === page && samePlace(mark.boxes, boxes))
      if (same) change(marks.map((mark) => (mark === same ? { ...mark, colour } : mark)))
      else if (marks.length >= PDF_MARKS_MAX) return null
      const id = same?.id ?? newId()
      if (!same) change([...marks, { id, page, colour, boxes }])
      return id
    },
    setNote: (id: string, note: string) =>
      change(marks.map((mark) => (mark.id === id ? { ...mark, note: note.slice(0, PDF_NOTE_MAX) } : mark))),
    remove: (id: string) => {
      pick(null)
      change(marks.filter((mark) => mark.id !== id))
    }
  }
}

/** The marks of the document on screen; null where nothing can be marked, such as a text. */
export const MarkingContext = createContext<ReturnType<typeof useMarks>>(null)

/** @returns the marks of the document on screen, or null */
export const useMarking = () => useContext(MarkingContext)

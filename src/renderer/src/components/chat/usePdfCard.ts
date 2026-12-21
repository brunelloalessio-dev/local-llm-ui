// What the person changes on a PDF card before saving: pages turned or taken out, and the values of a form.
import { createContext, useState } from 'react'
import type { PdfField, PdfOnMessage, PdfPage, PdfTurn } from '../../../../shared/pdfCard'
import type { UiMessage } from '../../../../shared/types'
import { usePdfStamps } from '../pdfSign/usePdfStamps'
import { useChatCommands, useProvided } from './conversation'

/** A page on the card: as the model proposed it, and whether the person took it out. */
export type CardPage = PdfPage & { removed: boolean }

/**
 * The state of a PDF card, and its answers. Nothing is kept until «Save»: the whole of it is sent with the click.
 *
 * @param message - the answer carrying the card
 * @param card - the card
 * @returns the pages and fields on screen, what changes them, and the two answers
 */
export function usePdfCard(message: UiMessage, card: PdfOnMessage) {
  const { onPdf } = useChatCommands()
  const [pages, setPages] = useState<CardPage[]>(() => card.pages.map((page) => ({ ...page, removed: false })))
  const [fields, setFields] = useState<PdfField[]>(card.fields ?? [])
  const [selected, setSelected] = useState<number | null>(null)
  const [problem, setProblem] = useState('')
  const [waiting, setWaiting] = useState(false)
  const kept = pages.filter((page) => !page.removed)
  const stamps = usePdfStamps(card)

  /** Changes the selected page. @param change - from the page to what changes in it */
  const changeSelected = (change: (page: CardPage) => Partial<CardPage>) =>
    setPages((all) => all.map((page, place) => (place === selected ? { ...page, ...change(page) } : page)))

  /** Sends the answer and shows why it did not work. @param choice - save or drop */
  async function answer(choice: 'salva' | 'no') {
    setWaiting(true)
    const edit = {
      pages: kept.map(({ removed: _removed, ...page }) => page),
      ...(card.fields ? { fields } : {}),
      ...stamps.stamps(pages.flatMap((page, place) => (page.removed ? [] : [place])))
    }
    setProblem(await onPdf(message.id, choice, choice === 'salva' ? edit : undefined))
    setWaiting(false)
  }

  return {
    card,
    pages,
    kept,
    fields,
    selected,
    problem,
    waiting,
    stamps,
    answer,
    /** Selects a page, or lets it go when it is the selected one. */
    select: (place: number) => setSelected((now) => (now === place ? null : place)),
    turnSelected: () => {
      changeSelected((page) => ({ turn: ((page.turn + 90) % 360) as PdfTurn }))
      // ! Its place was chosen on the page as it was: on a turned page it would land somewhere else.
      if (selected !== null) stamps.takeOff(selected)
    },
    toggleSelected: () => changeSelected((page) => ({ removed: !page.removed })),
    /** Writes the value of a field. */
    write: (name: string, value: string) =>
      setFields((all) => all.map((field) => (field.name === name ? { ...field, value } : field)))
  }
}

/** The state of the card, for its pages and fields. */
export type PdfCardState = ReturnType<typeof usePdfCard>
export const PdfCardContext = createContext<PdfCardState | null>(null)
/** @returns the state of the PDF card around this component */
export const usePdfCardState = () => useProvided(PdfCardContext)

// What the person adds on top of the pages of a PDF card: the drawn signature and the page numbers.
import { useState } from 'react'
import type { PdfOnMessage } from '../../../../shared/pdfCard'
import { keptInside, type NumberSpot, type PdfStamps, type SignaturePlace } from '../../../../shared/pdfStamps'
import { pictureOf, type SignaturePicture } from './signatureImage'

/** Where the signature is on one page, and the width of that page for every unit of its height. */
export type PlacedSignature = Omit<SignaturePlace, 'place'> & { page: number }

/** Where a new signature lands: at the bottom right, where most papers want it. */
const START = { x: 0.6, y: 0.76, width: 0.28 }

/**
 * The state of what is drawn on the pages. Like the rest of the card, nothing is kept until «Save».
 *
 * @param card - the card
 * @returns the signature, its places by page of the card, the page numbers, and what changes them
 */
export function usePdfStamps(card: PdfOnMessage) {
  const [numbers, setNumbers] = useState<NumberSpot | ''>(card.operation === 'numera' ? 'center' : '')
  const [picture, setPicture] = useState<SignaturePicture | null>(null)
  // Null until the first signature has landed by itself: taken off after that, it does not come back alone.
  const [places, setPlaces] = useState<Record<number, PlacedSignature> | null>(null)
  // The page shown on the big screen, or null when it is closed.
  const [signing, setSigning] = useState<number | null>(null)
  const [keptNote, setKeptNote] = useState(false)
  // Whether a signature is kept on this computer: the box «keep it» starts from here.
  const [isKept, setIsKept] = useState(false)

  /** Uses a signature: the places already chosen stay, cut to its shape. */
  const usePicture = (next: SignaturePicture | null) => {
    setPicture(next)
    if (next)
      setPlaces(
        (all) =>
          all &&
          Object.fromEntries(
            Object.entries(all).map(([place, at]) => [place, { ...at, ...keptInside(at, next.shape * at.page) }])
          )
      )
  }

  return {
    numbers,
    setNumbers,
    picture,
    usePicture,
    places: places ?? {},
    landed: places !== null,
    signing,
    /** Shows another page, or closes the big screen with null. */
    show: setSigning,
    keptNote,
    setKeptNote,
    isKept,
    setIsKept,
    /** Opens the big screen on a page, with the signature kept on this computer when there is one. */
    open: async (place: number) => {
      if (!picture) {
        const kept = await window.lume.signature?.read().catch(() => null)
        const found = kept ? await pictureOf(kept).catch(() => null) : null
        setPicture(found)
        setIsKept(found !== null)
      }
      setSigning(place)
    },
    /** Puts the signature on a page, or moves it there. @param page - width of the page for every unit of height */
    put: (place: number, page: number, at: Omit<SignaturePlace, 'place'> = START) => {
      if (!picture) return
      setPlaces((all) => ({ ...all, [place]: { ...keptInside(at, picture.shape * page), page } }))
    },
    /** Takes the signature off a page. */
    takeOff: (place: number) =>
      setPlaces(
        (all) => all && Object.fromEntries(Object.entries(all).filter(([existing]) => Number(existing) !== place))
      ),
    /** What to send with «Save». @param kept - for each page of the result, its place on the card */
    stamps: (kept: number[]): PdfStamps => {
      const signed = kept.flatMap((place, index) => {
        const at = places?.[place]
        return at ? [{ place: index, x: at.x, y: at.y, width: at.width }] : []
      })
      return {
        ...(numbers ? { numbers } : {}),
        ...(picture && signed.length ? { signature: { image: picture.src, places: signed } } : {})
      }
    }
  }
}

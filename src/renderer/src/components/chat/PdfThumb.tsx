import { useEffect, useRef, useState } from 'react'
import { usePageDrawing, type PageArt } from '../pdfSign/pageArt'
import { usePdfCardState } from './usePdfCard'

/** Longest side a small page is drawn at: sharp at the size of the card on a double-density screen. */
const THUMB_SIDE = 320

/**
 * A small page of a PDF card, turned as it will be saved, with the signature on it. It is drawn only once it
 * scrolls into view: a card may hold hundreds of pages.
 *
 * @param props.art what it is drawn from
 * @param props.place its place among the pages of the card
 * @returns the picture of the page
 */
export function PdfThumb({ art, place }: { art: PageArt; place: number }) {
  const { pages, stamps } = usePdfCardState()
  const page = pages[place]
  const signature = stamps.places[place]
  const canvas = useRef<HTMLCanvasElement>(null)
  const [seen, setSeen] = useState(false)

  useEffect(() => {
    const target = canvas.current
    if (!target) return
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) setSeen(true)
    })
    observer.observe(target)
    return () => observer.disconnect()
  }, [])
  usePageDrawing(canvas, seen ? art : null, page, THUMB_SIDE)

  return (
    <span className="relative block max-w-full">
      <canvas
        ref={canvas}
        aria-hidden="true"
        className={`block max-h-20 max-w-full rounded-sm bg-white ${page.removed ? 'opacity-20' : ''}`}
      />
      {signature && stamps.picture && !page.removed && (
        <img
          src={stamps.picture.src}
          alt=""
          className="absolute"
          style={{ left: `${signature.x * 100}%`, top: `${signature.y * 100}%`, width: `${signature.width * 100}%` }}
        />
      )}
    </span>
  )
}

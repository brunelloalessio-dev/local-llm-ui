/**
 * The «diapositive» block of an answer: a presentation as plain titles and points. The model writes only the words;
 * the card corrects them and Fioca writes the file. Logic only.
 */
import { SLIDE_POINTS_MAX, SLIDE_TEXT_MAX, SLIDES_MAX } from './limits'
import { isObject, isText, oneLine } from './validate'

/** One slide: its title and its bullet points. */
export type Slide = { title: string; points: string[] }
/** A presentation. The first slide is the cover. */
export type Deck = { title: string; slides: Slide[] }

/** One slide as written, or an empty one when it is something else. */
function slideOf(value: unknown): Slide {
  if (!isObject(value)) return { title: '', points: [] }
  const points = (Array.isArray(value.punti) ? value.punti : [])
    .filter(isText)
    .map((point) => oneLine(point, SLIDE_TEXT_MAX))
    .filter(Boolean)
    .slice(0, SLIDE_POINTS_MAX)
  return { title: oneLine(value.titolo, SLIDE_TEXT_MAX), points }
}

/**
 * Reads a «diapositive» block.
 *
 * @param source - the JSON the model wrote: `{"titolo", "diapositive": [{"titolo", "punti": []}]}`
 * @returns the presentation, or null when it has no slides
 */
export function parseSlides(source: string): Deck | null {
  let parsed: unknown
  try {
    parsed = JSON.parse(source)
  } catch {
    return null
  }
  if (!isObject(parsed) || !Array.isArray(parsed.diapositive)) return null
  const slides = parsed.diapositive
    .map(slideOf)
    .filter((slide) => slide.title || slide.points.length)
    .slice(0, SLIDES_MAX)
  return slides.length ? { title: oneLine(parsed.titolo, SLIDE_TEXT_MAX), slides } : null
}

import { useEffect, useRef, type RefObject } from 'react'
import { StickyNote } from 'lucide-react'
import type { SeenBox } from '../../../../shared/pdfMarks'
import { useLanguage } from '../../language'
import { Hint } from '../common/Hint'
import { useMarking } from './marking'
import type { FileNote } from './usePdfNotes'

/** Parts of the page as the place of a box. */
const placeOf = (box: SeenBox) => ({
  left: `${box.x * 100}%`,
  top: `${box.y * 100}%`,
  width: `${box.width * 100}%`,
  height: `${box.height * 100}%`
})

/**
 * The marks over the page, under its words: a click on one opens its note.
 *
 * @param props.canvas where the page is drawn: the marks follow its size
 * @param props.page the page on screen
 * @param props.notes the notes that were already in the file
 * @returns the marks and the little sheets of the notes
 */
export function PageMarks(props: { canvas: RefObject<HTMLCanvasElement | null>; page: number; notes: FileNote[] }) {
  const { canvas, page, notes } = props
  const layer = useRef<HTMLDivElement>(null)
  const marking = useMarking()
  const words = useLanguage().testi.marks

  useEffect(() => {
    const [target, drawn] = [layer.current, canvas.current]
    if (!target || !drawn) return
    const watch = new ResizeObserver(() => {
      target.style.left = `${drawn.offsetLeft}px`
      target.style.top = `${drawn.offsetTop}px`
      target.style.width = `${drawn.clientWidth}px`
      target.style.height = `${drawn.clientHeight}px`
    })
    watch.observe(drawn)
    return () => watch.disconnect()
  }, [canvas])

  const here = marking?.marks.filter((mark) => mark.page === page) ?? []
  const withNote = here.filter((mark) => mark.note)
  return (
    <div ref={layer} className="page-marks">
      {here.map((mark) =>
        mark.boxes.map((box, line) => (
          <button
            key={`${mark.id}-${line}`}
            type="button"
            tabIndex={line ? -1 : 0}
            aria-hidden={line > 0}
            aria-label={words.mark(mark.note ?? '')}
            data-colour={mark.colour}
            data-picked={marking?.picked && 'id' in marking.picked && marking.picked.id === mark.id}
            onClick={() => marking?.pick({ id: mark.id })}
            className="page-mark"
            style={placeOf(box)}
          />
        ))
      )}
      {withNote.map((mark) => {
        const last = mark.boxes[mark.boxes.length - 1]
        return (
          <Hint key={mark.id} text={mark.note ?? ''}>
            <button
              type="button"
              aria-label={words.mark(mark.note ?? '')}
              onClick={() => marking?.pick({ id: mark.id })}
              className="page-note"
              style={{ left: `${(last.x + last.width) * 100}%`, top: `${last.y * 100}%` }}
            >
              <StickyNote size={14} aria-hidden="true" />
            </button>
          </Hint>
        )
      })}
      {notes.map((note, index) => (
        <Hint key={index} text={note.text}>
          <button
            type="button"
            aria-label={words.inFile(note.text)}
            onClick={() => marking?.pick({ inFile: note.text })}
            className="page-note"
            style={{ left: `${note.x * 100}%`, top: `${note.y * 100}%` }}
          >
            <StickyNote size={14} aria-hidden="true" />
          </button>
        </Hint>
      ))}
    </div>
  )
}

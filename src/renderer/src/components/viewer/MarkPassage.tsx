import { useEffect } from 'react'
import { MARK_COLOURS } from '../../../../shared/pdfMarks'
import { useLanguage } from '../../language'
import { Hint } from '../common/Hint'
import { useMarking } from './marking'
import type { Passage } from './useSelectedPassage'

/**
 * The three colours and «Note», beside the field that asks about a sentence.
 *
 * @param props.passage the sentence selected
 * @param props.onDone drops the sentence, once it is marked
 * @returns the buttons, or nothing where the sentence is not on a page that can be marked
 */
export function MarkPassage({ passage, onDone }: { passage: Passage; onDone: () => void }) {
  const marking = useMarking()
  const words = useLanguage().testi.marks
  const { page, boxes, text } = passage
  const pick = marking?.pick
  // A sentence just selected closes the note that was open: one line at a time under the page.
  useEffect(() => pick?.(null), [pick, text])
  if (!marking || !page || !boxes?.length) return null
  return (
    <div className="flex items-center gap-1">
      {MARK_COLOURS.map((colour) => (
        <Hint key={colour} text={words.colours[colour]}>
          <button
            type="button"
            className="btn-icon"
            aria-label={words.colours[colour]}
            onClick={() => {
              marking.add(page, boxes, colour)
              onDone()
            }}
          >
            <span className="mark-dot" data-colour={colour} aria-hidden="true" />
          </button>
        </Hint>
      ))}
      <Hint text={words.noteHint}>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            const id = marking.add(page, boxes, 'yellow')
            onDone()
            if (id) marking.pick({ id })
          }}
        >
          {words.note}
        </button>
      </Hint>
    </div>
  )
}

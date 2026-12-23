import { useState } from 'react'
import { Presentation } from 'lucide-react'
import { slidesFile } from '../../../../shared/office/pptxWrite'
import { parseSlides, type Deck, type Slide } from '../../../../shared/slides'
import { useLanguage } from '../../language'
import { DragHint } from '../common/DragHint'
import { saveFile } from '../common/saveFile'
import { CodeBlock } from './CodeBlock'
import { SlideEditor } from './SlideEditor'
import { SlideGrid } from './SlideGrid'

const PPTX = 'application/vnd.openxmlformats-officedocument.presentationml.presentation'

/**
 * A «diapositive» block of an answer (proposal A of 22/12/2026): the slides in small, the one touched to correct under
 * them, and «Save .pptx». The file is written by Fioca, on this device.
 *
 * @param props.code the JSON the model wrote
 * @returns the card, or plain code when it cannot be read
 */
export function SlidesBlock({ code }: { code: string }) {
  const words = useLanguage().testi.slides
  // What was corrected: until then the card shows what the answer says, also while it is still being written.
  const [edited, setEdited] = useState<Deck | null>(null)
  const [picked, setPicked] = useState<number | null>(null)
  const deck = edited ?? parseSlides(code)
  if (!deck) return <CodeBlock code={code} lang="json" />
  const { slides, title } = deck

  /** The picked slide, corrected. */
  const change = (slide: Slide) => setEdited({ title, slides: slides.map((old, i) => (i === picked ? slide : old)) })

  const remove = () => {
    setEdited({ title, slides: slides.filter((_, i) => i !== picked) })
    setPicked(null)
  }

  /** The name of the file, after the presentation. */
  const fileName = () => `${(title || slides[0].title).replace(/[\\/:*?"<>|]+/g, ' ').trim() || words.fileName}.pptx`
  const save = () => saveFile(slidesFile(deck), PPTX, fileName())

  return (
    <section className="answer-card not-prose" aria-label={title || words.title}>
      <p className="card-head">
        <Presentation size={14} aria-hidden="true" />
        {words.title}
        <span className="ml-auto tabular-nums">{words.count(slides.length)}</span>
      </p>
      {title && <h3 className="mt-2 text-ui font-semibold">{title}</h3>}
      <SlideGrid slides={slides} picked={picked} onPick={setPicked} />
      {picked !== null && slides[picked] ? (
        <SlideEditor slide={slides[picked]} onChange={change} onRemove={slides.length > 1 ? remove : undefined} />
      ) : (
        <p className="mt-2 text-xs text-white/70">{words.hint}</p>
      )}
      <DragHint name={fileName()} content={() => slidesFile(deck)}>
        <button type="button" className="btn btn-solid mt-3" onClick={save}>
          {words.save}
        </button>
      </DragHint>
    </section>
  )
}

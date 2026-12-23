import { useRef, useState } from 'react'
import { Signature } from 'lucide-react'
import type { Letter } from '../../../../shared/letter'
import { letterDocx } from '../../../../shared/office/letterDocx'
import { useLanguage } from '../../language'
import { DragHint } from '../common/DragHint'
import { saveFile } from '../common/saveFile'
import { pictureOf, type SignaturePicture } from '../pdfSign/signatureImage'
import { SignaturePad } from '../pdfSign/SignaturePad'
import { ViewerFrame } from '../viewer/ViewerFrame'

const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'

/**
 * What can be done with a letter: put the signature kept on this computer under it, or draw one, and save it as a PDF
 * or a Word file. Only the window has the signature.
 *
 * @param props.letter the letter as corrected on the card
 * @returns the buttons, and the sheet to draw on while it is open
 */
export function LetterActions({ letter }: { letter: Letter }) {
  const { letter: words, pdf } = useLanguage().testi
  const [picture, setPicture] = useState<SignaturePicture | null>(null)
  const [drawing, setDrawing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const name = letter.subject.replace(/[\\/:*?"<>|]+/g, ' ').trim() || words.fileName

  /** Puts the kept signature under the letter; without one, opens the sheet to draw it. */
  async function sign() {
    const kept = await window.lume.signature?.read().catch(() => null)
    const found = kept ? await pictureOf(kept).catch(() => null) : null
    if (found) setPicture(found)
    else setDrawing(true)
  }

  // The PDF is made by the computer and takes a moment: a drag cannot wait, so it is made as the pointer arrives.
  const ready = useRef<{ key: string; made: Promise<Uint8Array | null>; bytes?: Uint8Array } | null>(null)
  const pdfKey = () => JSON.stringify([letter, picture?.src])

  /** Asks the computer for the PDF, once. @returns its bytes, or null when it could not be made */
  function makePdf(): Promise<Uint8Array | null> {
    const key = pdfKey()
    // ! The computer makes one PDF at a time: a click while the pointer's request is running waits for that one.
    if (ready.current?.key === key) return ready.current.made
    const request: NonNullable<typeof ready.current> = { key, made: Promise.resolve(null) }
    ready.current = request
    request.made = window.lume
      .pdfLettera(letter, picture?.src)
      .then(({ pdf: file }) => (file ? Uint8Array.from(atob(file), (char) => char.charCodeAt(0)) : null))
      .catch(() => null)
      .then((bytes) => {
        if (bytes) request.bytes = bytes
        // A failure is not kept: the next try asks again.
        else if (ready.current === request) ready.current = null
        return bytes
      })
    return request.made
  }

  /** Saves the PDF on this device. */
  async function savePdf() {
    setBusy(true)
    setProblem('')
    const bytes = await makePdf()
    setBusy(false)
    if (!bytes) return setProblem(words.failed)
    saveFile(bytes, 'application/pdf', `${name}.pdf`)
  }

  const wordFile = () => letterDocx(letter, words.subject, picture ?? undefined)

  return (
    <>
      {window.lume.signature && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="button" className="btn btn-outline" onClick={() => (picture ? setPicture(null) : void sign())}>
            <Signature size={14} aria-hidden="true" />
            {picture ? words.unsign : words.sign}
          </button>
          {picture && <p className="text-xs text-white/70">{words.signed}</p>}
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <DragHint
          name={`${name}.pdf`}
          content={() => (ready.current?.key === pdfKey() ? (ready.current.bytes ?? null) : null)}
        >
          <button
            type="button"
            className="btn btn-solid"
            disabled={busy}
            onClick={() => void savePdf()}
            onPointerEnter={() => void (window.lume.dragOut && makePdf())}
          >
            {words.savePdf}
          </button>
        </DragHint>
        <DragHint name={`${name}.docx`} content={wordFile}>
          <button type="button" className="btn btn-outline" onClick={() => saveFile(wordFile(), DOCX, `${name}.docx`)}>
            {words.saveWord}
          </button>
        </DragHint>
      </div>
      {problem && (
        <p className="mt-2 text-xs text-red-300" role="alert">
          {problem}
        </p>
      )}
      {drawing && (
        <ViewerFrame title={pdf.sign.title} onClose={() => setDrawing(false)}>
          <SignaturePad
            kept={false}
            onUse={(drawn, { refused }) => {
              setPicture(drawn)
              setDrawing(false)
              setProblem(refused ? pdf.sign.notKept : '')
            }}
          />
        </ViewerFrame>
      )}
    </>
  )
}

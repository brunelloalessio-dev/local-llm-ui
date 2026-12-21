import { useRef, useState } from 'react'
import { ImageUp } from 'lucide-react'
import { useLanguage } from '../../language'
import { usePdfCardState } from '../chat/usePdfCard'
import { SignatureSheet } from './SignatureSheet'
import { useSignatureDrawing } from './useSignatureDrawing'

/**
 * Where the signature is made: drawn with the mouse, the trackpad or a finger, or taken from a photo of paper.
 * It can be kept on this computer for the next time. No props: the signature goes into the state of the card.
 *
 * @returns the sheet of paper with its buttons
 */
export function SignaturePad() {
  const words = useLanguage().testi.pdf.sign
  const { stamps } = usePdfCardState()
  const drawing = useSignatureDrawing()
  const [keep, setKeep] = useState(stamps.isKept)
  const picker = useRef<HTMLInputElement>(null)

  /** Hands the signature to the card, and keeps it or forgets the one kept before. */
  async function use() {
    const picture = drawing.picture()
    const kept = keep ? await window.lume.signature?.keep(picture.src).catch(() => false) : true
    if (!keep) await window.lume.signature?.forget().catch(() => undefined)
    stamps.setKeptNote(!kept)
    stamps.setIsKept(keep && Boolean(kept))
    stamps.usePicture(picture)
  }

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col justify-center gap-3 overflow-y-auto p-4">
      <div>
        <h3 className="text-ui font-semibold">{words.pad}</h3>
        <p className="text-xs text-white/70">{words.padHint}</p>
      </div>
      <SignatureSheet drawing={drawing} />
      <label className="flex min-h-9 items-center gap-3 text-sm">
        <input
          type="checkbox"
          className="size-4 shrink-0"
          checked={keep}
          onChange={(event) => setKeep(event.target.checked)}
        />
        {words.keep}
      </label>
      {drawing.noInk && <p className="text-xs text-red-300">{words.noInk}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-solid" disabled={drawing.empty} onClick={() => void use()}>
          {words.use}
        </button>
        <button type="button" className="btn btn-outline" onClick={() => picker.current?.click()}>
          <ImageUp size={14} aria-hidden="true" />
          {words.fromPhoto}
        </button>
        <button type="button" className="btn btn-ghost" disabled={drawing.empty} onClick={drawing.clear}>
          {words.clear}
        </button>
        <input
          ref={picker}
          type="file"
          accept="image/*"
          hidden
          onChange={(event) => {
            void drawing.read(event.target.files?.[0])
            event.target.value = ''
          }}
        />
      </div>
      <p className="text-xs text-white/70">{words.drawing}</p>
    </div>
  )
}

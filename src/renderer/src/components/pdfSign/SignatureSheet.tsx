import { smoothPath } from '../../../../shared/pdfStamps'
import { useLanguage } from '../../language'
import { INK, PEN } from './signatureImage'
import type { useSignatureDrawing } from './useSignatureDrawing'

/**
 * The white sheet a signature is drawn on.
 *
 * @param props.drawing what is on it, and what draws
 * @returns the sheet
 */
export function SignatureSheet({ drawing }: { drawing: ReturnType<typeof useSignatureDrawing> }) {
  const words = useLanguage().testi.pdf.sign
  return (
    <div className="pdf-paper relative h-64 shrink-0 overflow-hidden rounded-xl border border-white/20">
      {drawing.photo && (
        <img src={drawing.photo.src} alt="" className="absolute inset-0 h-full w-full object-contain p-6" />
      )}
      <svg
        role="img"
        aria-label={words.pad}
        className="absolute inset-0 h-full w-full cursor-crosshair touch-none"
        {...drawing.handlers}
      >
        <g fill="none" stroke={INK} strokeWidth={PEN} strokeLinecap="round" strokeLinejoin="round">
          {drawing.strokes.map((stroke, index) => (
            <path key={index} d={smoothPath(stroke)} />
          ))}
        </g>
      </svg>
    </div>
  )
}

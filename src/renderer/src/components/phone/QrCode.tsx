import { useMemo } from 'react'
import { qrDrawing } from '../../../../shared/qr'

/**
 * A QR code. Dark on cream although Fioca is dark: readers want a light background.
 *
 * @param props.text text inside the code
 * @param props.label description for screen readers
 * @returns the drawing
 */
export function QrCode({ text, label }: { text: string; label: string }) {
  const { lato: side, tracciato: path } = useMemo(() => qrDrawing(text), [text])
  return (
    <svg
      viewBox={`0 0 ${side} ${side}`}
      role="img"
      aria-label={label}
      shapeRendering="crispEdges"
      className="block aspect-square w-full max-w-[16rem] rounded-xl"
    >
      <rect width={side} height={side} fill="#f4efe6" />
      <path d={path} fill="#1a140c" />
    </svg>
  )
}

import { useMemo } from 'react'
import { disegnoQR } from '../../../../shared/qr'

/**
 * A QR code. Dark on cream although Fioca is dark: readers want a light background.
 *
 * @param props.testo text inside the code
 * @param props.etichetta description for screen readers
 * @returns the drawing
 */
export function CodiceQR({ testo, etichetta }: { testo: string; etichetta: string }) {
  const { lato, tracciato } = useMemo(() => disegnoQR(testo), [testo])
  return (
    <svg
      viewBox={`0 0 ${lato} ${lato}`}
      role="img"
      aria-label={etichetta}
      shapeRendering="crispEdges"
      className="block aspect-square w-full max-w-[16rem] rounded-xl"
    >
      <rect width={lato} height={lato} fill="#f4efe6" />
      <path d={tracciato} fill="#1a140c" />
    </svg>
  )
}

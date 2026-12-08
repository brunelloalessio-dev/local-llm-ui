import { useEffect, useMemo, useRef, useState } from 'react'
import { disegnoQR, type Destinazione } from '../../../shared/qr'

/** Scuro su crema anche se Fioca è scura: i lettori vogliono il fondo chiaro. */
function CodiceQR({ testo, etichetta }: { testo: string; etichetta: string }) {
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

/**
 * Il tasto «Mostra il QR» e, dopo il tocco, il QR con sotto dove porta.
 * Con il codice il QR è la chiave di casa: chi lo usa gli dà una `key` che cambia con la scelta, così si richiude.
 */
export function MostraQR({ destinazione }: { destinazione: Destinazione }) {
  const [aperto, setAperto] = useState(false)
  const quadro = useRef<HTMLDivElement>(null)
  const { link, indirizzo, conCodice } = destinazione

  // In fondo a un foglio il QR nascerebbe fuori vista.
  useEffect(() => {
    if (aperto) quadro.current?.scrollIntoView({ block: 'nearest' })
  }, [aperto])

  return (
    <div className="space-y-2">
      <button
        type="button"
        aria-expanded={aperto}
        onClick={() => setAperto((prima) => !prima)}
        className="rounded-full border border-white/20 px-3 py-1.5 text-xs hover:bg-white/10"
      >
        {aperto ? 'Nascondi il QR' : 'Mostra il QR'}
      </button>
      {aperto && (
        <div ref={quadro} className="space-y-1.5">
          <CodiceQR testo={link} etichetta={conCodice ? 'Codice QR con il tuo link di accesso' : `Codice QR che porta a ${indirizzo}`} />
          <p className="selezionabile break-all text-xs leading-5 text-white/70">
            {conCodice ? `Porta a ${indirizzo}, con il codice dentro.` : indirizzo}
          </p>
          {conCodice && <p className="text-xs leading-5 text-amber-100/80">È la chiave di casa: chi lo inquadra entra.</p>}
        </div>
      )}
    </div>
  )
}

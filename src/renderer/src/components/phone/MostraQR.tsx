import { useEffect, useRef, useState } from 'react'
import type { Destinazione } from '../../../../shared/qr'
import { useLingua } from '../../lingua'
import { CodiceQR } from './CodiceQR'

/**
 * The button that shows the QR and, once pressed, the QR with where it leads below.
 *
 * ! With the code on, the QR is the key to the house: whoever uses this gives it a key prop that
 * ! changes with the choice, so that it closes again.
 *
 * @param props.destinazione link in the QR, address to show and whether the code is inside
 * @returns the button and, when open, the code
 */
export function MostraQR({ destinazione }: { destinazione: Destinazione }) {
  const [aperto, setAperto] = useState(false)
  const quadro = useRef<HTMLDivElement>(null)
  const { link, indirizzo, conCodice } = destinazione
  const t = useLingua().testi.qr

  // At the bottom of a sheet the QR would appear out of view.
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
        {aperto ? t.nascondi : t.mostra}
      </button>
      {aperto && (
        <div ref={quadro} className="space-y-1.5">
          <CodiceQR testo={link} etichetta={conCodice ? t.conLink : t.portaA(indirizzo)} />
          <p className="selezionabile break-all text-xs leading-5 text-white/70">
            {conCodice ? t.conDentro(indirizzo) : indirizzo}
          </p>
          {conCodice && <p className="text-xs leading-5 text-amber-100/80">{t.chiave}</p>}
        </div>
      )}
    </div>
  )
}

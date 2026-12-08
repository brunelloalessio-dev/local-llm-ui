import { useEffect, useRef, useState } from 'react'
import type { QrTarget } from '../../../../shared/qr'
import { useLanguage } from '../../language'
import { QrCode } from './QrCode'

/**
 * The button that shows the QR and, once pressed, the QR with where it leads below.
 *
 * ! With the code on, the QR is the key to the house: whoever uses this gives it a key prop that
 * ! changes with the choice, so that it closes again.
 *
 * @param props.target link in the QR, address to show and whether the code is inside
 * @returns the button and, when open, the code
 */
export function QrReveal({ target }: { target: QrTarget }) {
  const [open, setOpen] = useState(false)
  const panel = useRef<HTMLDivElement>(null)
  const { link, indirizzo, conCodice } = target
  const t = useLanguage().testi.qr

  // At the bottom of a sheet the QR would appear out of view.
  useEffect(() => {
    if (open) panel.current?.scrollIntoView({ block: 'nearest' })
  }, [open])

  return (
    <div className="space-y-2">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((was) => !was)}
        className="rounded-full border border-white/20 px-3 py-1.5 text-xs hover:bg-white/10"
      >
        {open ? t.nascondi : t.mostra}
      </button>
      {open && (
        <div ref={panel} className="space-y-1.5">
          <QrCode text={link} label={conCodice ? t.conLink : t.portaA(indirizzo)} />
          <p className="selezionabile break-all text-xs leading-5 text-white/70">
            {conCodice ? t.conDentro(indirizzo) : indirizzo}
          </p>
          {conCodice && <p className="text-xs leading-5 text-amber-100/80">{t.chiave}</p>}
        </div>
      )}
    </div>
  )
}

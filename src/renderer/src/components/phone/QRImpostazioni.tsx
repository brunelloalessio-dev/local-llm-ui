import { useState } from 'react'
import { destinazioneQR, type ChiEntra, type TipoTelefono } from '../../../../shared/qr'
import type { RemoteInfo } from '../../../../shared/types'
import { MostraQR } from './MostraQR'
import { SceltaTelefono } from './SceltaTelefono'

/**
 * The QR in Settings. There are no steps there: the phone type is asked only when it changes
 * where the QR leads.
 *
 * @param props.chi who can get in
 * @param props.rete network addresses of this computer, null until known
 * @returns the choice and the QR button, or nothing if there is nowhere to lead
 */
export function QRImpostazioni({ chi, rete }: { chi: ChiEntra; rete: RemoteInfo | null }) {
  const [quale, setQuale] = useState<TipoTelefono>('iphone')
  const destinazione = destinazioneQR(chi, quale, rete)
  if (!destinazione) return null
  return (
    <div className="space-y-2">
      {chi === 'aperta' && <SceltaTelefono quale={quale} onScelta={setQuale} />}
      <MostraQR key={`${chi}-${quale}`} destinazione={destinazione} />
    </div>
  )
}

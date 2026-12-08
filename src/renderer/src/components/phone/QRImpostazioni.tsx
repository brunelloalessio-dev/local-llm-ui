import { useState } from 'react'
import { destinazioneQR, type ChiEntra, type TipoTelefono } from '../../../../shared/qr'
import type { RemoteInfo } from '../../../../shared/types'
import { MostraQR } from './MostraQR'
import { SceltaTelefono } from './SceltaTelefono'

/** Nelle Impostazioni non ci sono i passi: il telefono si chiede solo quando cambia dove porta il QR. */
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

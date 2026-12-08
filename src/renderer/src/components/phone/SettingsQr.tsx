import { useState } from 'react'
import { qrTarget, type WhoCanEnter, type PhoneKind } from '../../../../shared/qr'
import type { RemoteInfo } from '../../../../shared/types'
import { QrReveal } from './QrReveal'
import { PhoneChoice } from './PhoneChoice'

/**
 * The QR in Settings. There are no steps there: the phone type is asked only when it changes
 * where the QR leads.
 *
 * @param props.access who can get in
 * @param props.network network addresses of this computer, null until known
 * @returns the choice and the QR button, or nothing if there is nowhere to lead
 */
export function SettingsQr({ access, network }: { access: WhoCanEnter; network: RemoteInfo | null }) {
  const [phone, setPhone] = useState<PhoneKind>('iphone')
  const target = qrTarget(access, phone, network)
  if (!target) return null
  return (
    <div className="space-y-2">
      {access === 'aperta' && <PhoneChoice selected={phone} onSelect={setPhone} />}
      <QrReveal key={`${access}-${phone}`} target={target} />
    </div>
  )
}

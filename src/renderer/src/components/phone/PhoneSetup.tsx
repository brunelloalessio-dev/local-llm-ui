import { useEffect, useState } from 'react'
import { qrTarget, PAGE_HOST, type WhoCanEnter, type PhoneKind } from '../../../../shared/qr'
import type { RemoteInfo, Settings } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { QrReveal } from './QrReveal'
import { PhoneChoice } from './PhoneChoice'

/** The choices of who can get in, with their settings. The first question of the first start uses them too. */
export const ACCESS_CHOICES: { id: WhoCanEnter; patch: Partial<Settings> }[] = [
  { id: 'aperta', patch: { soloMac: false, richiediCodice: false } },
  { id: 'codice', patch: { soloMac: false, richiediCodice: true } },
  { id: 'nessuno', patch: { soloMac: true } }
]

/**
 * Which of those choices the settings correspond to.
 *
 * @param settings current settings
 * @returns 'nessuno', 'codice' or 'aperta'
 */
export const accessFrom = ({ soloMac, richiediCodice }: Settings): WhoCanEnter =>
  soloMac ? 'nessuno' : richiediCodice ? 'codice' : 'aperta'

/**
 * How to put Fioca on the phone's home screen and, on the computer, who can get in.
 *
 * @param props.settings current settings
 * @param props.onSettings saves a change to the settings
 * @returns the choices, the steps for that phone, QR and link
 */
export function PhoneSetup({
  settings,
  onSettings
}: {
  settings: Settings
  onSettings: (patch: Partial<Settings>) => void
}) {
  const onComputer = window.lume.kind !== 'remote'
  const [info, setInfo] = useState<RemoteInfo | null>(null)
  const [phone, setPhone] = useState<PhoneKind>(() => (/Android/.test(navigator.userAgent) ? 'android' : 'iphone'))
  const [copied, setCopied] = useState(false)
  const access = accessFrom(settings)
  const { testi: labels } = useLanguage()
  const t = labels.telefono

  useEffect(() => {
    if (!onComputer) return
    /** Reads addresses and whether a device has connected. */
    const read = () => void window.lume.remoteInfo?.().then(setInfo)
    read()
    const timer = window.setInterval(read, 3000)
    return () => window.clearInterval(timer)
  }, [onComputer, access])

  if (!onComputer && document.documentElement.classList.contains('pwa')) {
    return <p className="text-sm leading-6 text-white/60">{t.giaInHome}</p>
  }

  const address = info?.nome || info?.indirizzo || 'http://lume.local:8787'
  const withLink = onComputer && access === 'codice'
  // Away from the computer info stays empty, so there is no QR.
  const target = qrTarget(access, phone, info)
  const steps =
    phone === 'iphone'
      ? [t.stessaWifi, withLink ? t.safariLink : t.safari(address), t.condividi, t.apriIcona]
      : [
          t.stessaWifi,
          withLink ? t.chromeLink : t.chrome(PAGE_HOST),
          withLink ? t.dalMenu : t.premiInstalla,
          withLink ? t.apriIcona : t.reteLocale
        ]

  return (
    <div className="space-y-3 text-sm">
      {onComputer && (
        <div className="space-y-1.5" role="radiogroup" aria-label={t.chiPuoEntrare}>
          <p className="text-xs text-white/50">{t.chiPuoEntrare}</p>
          {ACCESS_CHOICES.map((choice) => (
            <button
              key={choice.id}
              type="button"
              role="radio"
              aria-checked={access === choice.id}
              onClick={() => {
                setCopied(false)
                onSettings(choice.patch)
              }}
              className={`block w-full rounded-xl border px-3 py-2 text-left ${access === choice.id ? 'border-[#f4efe6]/70 bg-white/[0.06]' : 'border-white/10 hover:bg-white/[0.04]'}`}
            >
              <span className="block text-white/90">{labels.chiEntra[choice.id].titolo}</span>
              <span className="block text-xs text-white/50">{labels.chiEntra[choice.id].testo}</span>
            </button>
          ))}
        </div>
      )}
      {info?.errore && <p className="text-xs leading-5 text-red-300">{info.errore}</p>}
      {onComputer && access === 'nessuno' ? (
        <p className="text-xs leading-5 text-white/50">{t.scegliVoce}</p>
      ) : (
        <>
          <PhoneChoice selected={phone} onSelect={setPhone} />
          <ol className="selezionabile list-decimal space-y-1 pl-5 leading-6 text-white/80">
            {steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          {target && <QrReveal key={`${access}-${phone}`} target={target} />}
          {withLink && info?.lanLink && (
            <button
              type="button"
              className="rounded-full border border-white/20 px-3 py-1.5 text-xs hover:bg-white/10"
              onClick={() => {
                void navigator.clipboard.writeText(info.lanLink || '').then(() => setCopied(true))
              }}
            >
              {copied ? t.linkCopiato : t.copiaLink}
            </button>
          )}
          {onComputer && !withLink && phone === 'iphone' && (
            <p className="selezionabile text-xs leading-5 text-white/50">
              {info?.nome && info.indirizzo ? `${t.altroIndirizzo(info.indirizzo)} ` : ''}
              {t.soloIndirizzo}
            </p>
          )}
          {info?.visto && <p className="text-xs text-emerald-300">{t.collegato}</p>}
        </>
      )}
    </div>
  )
}

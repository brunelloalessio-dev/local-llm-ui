import { useEffect, useState } from 'react'
import { destinazioneQR, PAGINA, type ChiEntra, type TipoTelefono } from '../../../../shared/qr'
import type { RemoteInfo, Settings } from '../../../../shared/types'
import { useLingua } from '../../lingua'
import { MostraQR } from './MostraQR'

/** Le usa anche la prima domanda del primo avvio. */
export const SCELTE: { id: ChiEntra; patch: Partial<Settings> }[] = [
  { id: 'aperta', patch: { soloMac: false, richiediCodice: false } },
  { id: 'codice', patch: { soloMac: false, richiediCodice: true } },
  { id: 'nessuno', patch: { soloMac: true } }
]

export const chiEntra = ({ soloMac, richiediCodice }: Settings): ChiEntra =>
  soloMac ? 'nessuno' : richiediCodice ? 'codice' : 'aperta'

/** Come mettere Fioca sulla schermata Home del telefono, e chi può entrare. */
export function Telefono({ settings, onSettings }: { settings: Settings; onSettings: (patch: Partial<Settings>) => void }) {
  const sulComputer = window.lume.kind !== 'remote'
  const [info, setInfo] = useState<RemoteInfo | null>(null)
  const [quale, setQuale] = useState<TipoTelefono>(() => (/Android/.test(navigator.userAgent) ? 'android' : 'iphone'))
  const [copiato, setCopiato] = useState(false)
  const chi = chiEntra(settings)
  const { testi } = useLingua()
  const t = testi.telefono

  useEffect(() => {
    if (!sulComputer) return
    const leggi = () => void window.lume.remoteInfo?.().then(setInfo)
    leggi()
    const giro = window.setInterval(leggi, 3000)
    return () => window.clearInterval(giro)
  }, [sulComputer, chi])

  if (!sulComputer && document.documentElement.classList.contains('pwa')) {
    return <p className="text-sm leading-6 text-white/60">{t.giaInHome}</p>
  }

  const indirizzo = info?.nome || info?.indirizzo || 'http://lume.local:8787'
  const conLink = sulComputer && chi === 'codice'
  // Fuori dal computer `info` resta vuoto, quindi niente QR.
  const destinazione = destinazioneQR(chi, quale, info)
  const passi =
    quale === 'iphone'
      ? [t.stessaWifi, conLink ? t.safariLink : t.safari(indirizzo), t.condividi, t.apriIcona]
      : [
          t.stessaWifi,
          conLink ? t.chromeLink : t.chrome(PAGINA),
          conLink ? t.dalMenu : t.premiInstalla,
          conLink ? t.apriIcona : t.reteLocale
        ]

  return (
    <div className="space-y-3 text-sm">
      {sulComputer && (
        <div className="space-y-1.5" role="radiogroup" aria-label={t.chiPuoEntrare}>
          <p className="text-xs text-white/50">{t.chiPuoEntrare}</p>
          {SCELTE.map((scelta) => (
            <button
              key={scelta.id}
              type="button"
              role="radio"
              aria-checked={chi === scelta.id}
              onClick={() => {
                setCopiato(false)
                onSettings(scelta.patch)
              }}
              className={`block w-full rounded-xl border px-3 py-2 text-left ${chi === scelta.id ? 'border-[#f4efe6]/70 bg-white/[0.06]' : 'border-white/10 hover:bg-white/[0.04]'}`}
            >
              <span className="block text-white/90">{testi.chiEntra[scelta.id].titolo}</span>
              <span className="block text-xs text-white/50">{testi.chiEntra[scelta.id].testo}</span>
            </button>
          ))}
        </div>
      )}
      {info?.errore && <p className="text-xs leading-5 text-red-300">{info.errore}</p>}
      {sulComputer && chi === 'nessuno' ? (
        <p className="text-xs leading-5 text-white/50">{t.scegliVoce}</p>
      ) : (
        <>
          <SceltaTelefono quale={quale} onScelta={setQuale} />
          <ol className="selezionabile list-decimal space-y-1 pl-5 leading-6 text-white/80">
            {passi.map((passo) => (
              <li key={passo}>{passo}</li>
            ))}
          </ol>
          {destinazione && <MostraQR key={`${chi}-${quale}`} destinazione={destinazione} />}
          {conLink && info?.lanLink && (
            <button
              type="button"
              className="rounded-full border border-white/20 px-3 py-1.5 text-xs hover:bg-white/10"
              onClick={() => {
                void navigator.clipboard.writeText(info.lanLink || '').then(() => setCopiato(true))
              }}
            >
              {copiato ? t.linkCopiato : t.copiaLink}
            </button>
          )}
          {sulComputer && !conLink && quale === 'iphone' && (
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

function SceltaTelefono({ quale, onScelta }: { quale: TipoTelefono; onScelta: (tipo: TipoTelefono) => void }) {
  const { testi } = useLingua()
  return (
    <div className="flex gap-1.5" role="group" aria-label={testi.telefono.quale}>
      {(['iphone', 'android'] as const).map((tipo) => (
        <button
          key={tipo}
          type="button"
          aria-pressed={quale === tipo}
          onClick={() => onScelta(tipo)}
          className={`rounded-full px-3 py-1 text-xs ${quale === tipo ? 'tono' : 'text-white/60 hover:bg-white/10'}`}
        >
          {tipo === 'iphone' ? 'iPhone' : 'Android'}
        </button>
      ))}
    </div>
  )
}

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

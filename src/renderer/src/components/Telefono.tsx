import { useEffect, useState } from 'react'
import { destinazioneQR, PAGINA, type ChiEntra, type TipoTelefono } from '../../../shared/qr'
import type { RemoteInfo, Settings } from '../../../shared/types'
import { MostraQR } from './CodiceQR'

/** Le usa anche la prima domanda del primo avvio. */
export const SCELTE: { id: ChiEntra; titolo: string; testo: string; patch: Partial<Settings> }[] = [
  { id: 'aperta', titolo: 'Chiunque sulla mia Wi-Fi', testo: 'Apre Lume senza chiedere niente, chat comprese.', patch: { soloMac: false, richiediCodice: false } },
  { id: 'codice', titolo: 'Solo con il mio link', testo: 'Meglio se la rete non è solo tua.', patch: { soloMac: false, richiediCodice: true } },
  { id: 'nessuno', titolo: 'Nessuno', testo: 'Lume si usa solo da questo computer.', patch: { soloMac: true } }
]

export const chiEntra = ({ soloMac, richiediCodice }: Settings): ChiEntra =>
  soloMac ? 'nessuno' : richiediCodice ? 'codice' : 'aperta'

/** Come mettere Lume sulla schermata Home del telefono, e chi può entrare. */
export function Telefono({ settings, onSettings }: { settings: Settings; onSettings: (patch: Partial<Settings>) => void }) {
  const sulComputer = window.lume.kind !== 'remote'
  const [info, setInfo] = useState<RemoteInfo | null>(null)
  const [quale, setQuale] = useState<TipoTelefono>(() => (/Android/.test(navigator.userAgent) ? 'android' : 'iphone'))
  const [copiato, setCopiato] = useState(false)
  const chi = chiEntra(settings)

  useEffect(() => {
    if (!sulComputer) return
    const leggi = () => void window.lume.remoteInfo?.().then(setInfo)
    leggi()
    const giro = window.setInterval(leggi, 3000)
    return () => window.clearInterval(giro)
  }, [sulComputer, chi])

  if (!sulComputer && document.documentElement.classList.contains('pwa')) {
    return <p className="text-sm leading-6 text-white/60">Lume è già sulla schermata Home di questo dispositivo.</p>
  }

  const indirizzo = info?.nome || info?.indirizzo || 'http://lume.local:8787'
  const conLink = sulComputer && chi === 'codice'
  // Fuori dal computer `info` resta vuoto, quindi niente QR.
  const destinazione = destinazioneQR(chi, quale, info)
  const passi =
    quale === 'iphone'
      ? [
          'Collega il telefono alla stessa Wi-Fi del computer.',
          conLink ? 'In Safari apri il link che hai copiato.' : `In Safari apri ${indirizzo}`,
          'Premi Condividi, poi «Aggiungi a Home».',
          'Apri Lume dall’icona.'
        ]
      : [
          'Collega il telefono alla stessa Wi-Fi del computer.',
          conLink ? 'In Chrome apri il link che hai copiato.' : `In Chrome apri ${PAGINA}`,
          conLink ? 'Dal menu scegli «Aggiungi a schermata Home».' : 'Premi «Installa l’app», o dal menu «Aggiungi a schermata Home».',
          conLink ? 'Apri Lume dall’icona.' : 'Consenti l’accesso alla rete locale.'
        ]

  return (
    <div className="space-y-3 text-sm">
      {sulComputer && (
        <div className="space-y-1.5" role="radiogroup" aria-label="Chi può entrare">
          <p className="text-xs text-white/50">Chi può entrare</p>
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
              <span className="block text-white/90">{scelta.titolo}</span>
              <span className="block text-xs text-white/50">{scelta.testo}</span>
            </button>
          ))}
        </div>
      )}
      {info?.errore && <p className="text-xs leading-5 text-red-300">{info.errore}</p>}
      {sulComputer && chi === 'nessuno' ? (
        <p className="text-xs leading-5 text-white/50">Per collegare il telefono scegli una delle prime due voci.</p>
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
              {copiato ? 'Link copiato' : 'Copia il link'}
            </button>
          )}
          {sulComputer && !conLink && quale === 'iphone' && (
            <p className="selezionabile text-xs leading-5 text-white/50">
              {info?.nome && info.indirizzo ? `Se non si apre, prova ${info.indirizzo}. ` : ''}
              Su iPhone va aperto l’indirizzo del computer: dalla pagina pubblica Safari non lo raggiunge.
            </p>
          )}
          {info?.visto && <p className="text-xs text-emerald-300">Un dispositivo si è collegato.</p>}
        </>
      )}
    </div>
  )
}

function SceltaTelefono({ quale, onScelta }: { quale: TipoTelefono; onScelta: (tipo: TipoTelefono) => void }) {
  return (
    <div className="flex gap-1.5" role="group" aria-label="Che telefono hai">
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

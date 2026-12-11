import { useState } from 'react'
import type { TailscaleInfo } from '../../../../shared/tailscale'
import { useLanguage } from '../../language'

/** The page where Tailscale is downloaded and the one where HTTPS is switched on. */
const DOWNLOAD = 'https://tailscale.com/download'
const ADMIN = 'https://login.tailscale.com/admin/dns'

/**
 * What is missing for the Tailscale switch, or the address when it works, plus warnings and errors.
 *
 * @param props.info where Tailscale stands
 * @returns the lines under the switch
 */
export function TailscaleNotes({ info }: { info: TailscaleInfo }) {
  const t = useLanguage().testi.impostazioni.tailscale
  const [copied, setCopied] = useState(false)
  const link = (label: string, url: string) => (
    <button
      type="button"
      className="text-xs text-white/70 underline underline-offset-2"
      onClick={() => void window.lume.openExternal(url)}
    >
      {label}
    </button>
  )
  const known = info.error === 'busy' ? t.occupata : info.error === 'local' ? t.soloQui : ''
  const reason = known || (info.error.startsWith('timeout') ? t.scaduto : `${t.errore} ${info.error}`)
  return (
    <div className="space-y-1 px-4 pb-3 text-xs leading-5 text-white/55">
      {info.kind === 'missing' && (
        <p>
          {t.mancante} {link(t.scarica, DOWNLOAD)}
        </p>
      )}
      {info.kind === 'signedOut' && <p>{t.fuori}</p>}
      {info.kind === 'noHttps' && (
        <p>
          {t.senzaHttps} {link(t.pannello, ADMIN)}
        </p>
      )}
      {info.kind === 'ready' && <p>{t.pronto}</p>}
      {info.kind === 'on' && (
        <>
          <input
            readOnly
            value={info.address}
            aria-label={t.nome}
            className="field"
            spellCheck={false}
            onFocus={(event) => event.target.select()}
          />
          <button
            type="button"
            className="underline underline-offset-2"
            onClick={() =>
              void navigator.clipboard.writeText(info.address).then(
                () => setCopied(true),
                () => setCopied(false)
              )
            }
          >
            {copied ? t.copiato : t.copia}
          </button>
          <p>{t.acceso}</p>
          {info.funnel && <p className="text-red-300">{t.funnel}</p>}
        </>
      )}
      {info.error && <p className="text-red-300">{reason}</p>}
    </div>
  )
}

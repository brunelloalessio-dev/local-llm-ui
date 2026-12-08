import { useState } from 'react'
import type { Testi } from '../../../../shared/lingue/index'
import type { RemoteInfo, Settings } from '../../../../shared/types'
import { QRImpostazioni } from '../phone/QRImpostazioni'
import { Gruppo } from './Gruppo'
import { Levetta } from './Levetta'
import { Pannello } from './Pannello'
import type { Scheda, SetSetting } from './tabs'

/**
 * The "phone" tab: who can reach this computer, the link with the code and the QR.
 *
 * @param props.scheda tab open now
 * @param props.initial settings as saved
 * @param props.form settings being edited
 * @param props.set changes one setting in the form
 * @param props.t Settings texts
 * @param props.sulMac true in the window of the computer that acts as server
 * @param props.link link that includes the code, empty if there is none
 * @param props.rete network addresses of this computer, null until known
 * @param props.erroreRete network error, empty if none
 * @returns the panel of the tab
 */
export function PhoneTab({
  scheda,
  initial,
  form,
  set,
  t,
  sulMac,
  link,
  rete,
  erroreRete
}: {
  scheda: Scheda
  initial: Settings
  form: Settings
  set: SetSetting
  t: Testi['impostazioni']
  sulMac: boolean
  link: string
  rete: RemoteInfo | null
  erroreRete: string
}) {
  const [copiato, setCopiato] = useState(false)

  return (
    <Pannello id="telefono" scelta={scheda}>
      {erroreRete && <p className="px-1 text-xs leading-5 text-red-300">{erroreRete}</p>}
      <Gruppo>
        <Levetta nome={t.rete.soloQui} checked={Boolean(form.soloMac)} onChange={(acceso) => set('soloMac', acceso)} />
        <Levetta
          nome={t.rete.codice}
          checked={Boolean(form.richiediCodice)}
          onChange={(acceso) => set('richiediCodice', acceso)}
        />
      </Gruppo>
      <div className="space-y-2 px-1">
        {form.soloMac ? (
          <p className="text-xs leading-5 text-white/50">{t.rete.chiusa}</p>
        ) : form.richiediCodice ? (
          link ? (
            <div className="space-y-1">
              <input readOnly value={link} aria-label={t.rete.link} className="field" spellCheck={false} onFocus={(event) => event.target.select()} />
              <button
                type="button"
                className="text-xs text-white/70 underline decoration-white/20 underline-offset-2"
                onClick={() => {
                  void navigator.clipboard.writeText(link).then(
                    () => setCopiato(true),
                    () => setCopiato(false)
                  )
                }}
              >
                {copiato ? t.rete.copiato : t.rete.copia}
              </button>
            </div>
          ) : (
            <p className="text-xs leading-5 text-white/50">
              {sulMac
                ? initial.richiediCodice
                  ? t.rete.senzaRete
                  : t.rete.primaSalva
                : t.rete.linkSulComputer}
            </p>
          )
        ) : (
          <p className="text-xs leading-5 text-white/50">
            {t.rete.aperta}
          </p>
        )}
        {/* Only for what is already saved: before saving, the QR would lead where nobody can get in yet. */}
        {!form.soloMac && !initial.soloMac && Boolean(form.richiediCodice) === Boolean(initial.richiediCodice) && (
          <QRImpostazioni chi={initial.richiediCodice ? 'codice' : 'aperta'} rete={rete} />
        )}
      </div>
    </Pannello>
  )
}

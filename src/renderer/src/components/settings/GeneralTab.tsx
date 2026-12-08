import { ChevronRight } from 'lucide-react'
import { LINGUE, TESTI, type SceltaLingua, type Testi } from '../../../../shared/lingue/index'
import type { Settings } from '../../../../shared/types'
import { Scelta } from '../common/Scelta'
import { Gruppo } from './Gruppo'
import { Levetta } from './Levetta'
import { Pannello } from './Pannello'
import { Riga } from './Riga'
import type { Scheda, SetSetting } from './tabs'

export function GeneralTab({
  scheda,
  form,
  set,
  testi,
  sulMac,
  digestChiuso,
  onControlla
}: {
  scheda: Scheda
  form: Settings
  set: SetSetting
  testi: Testi
  sulMac: boolean
  digestChiuso: boolean
  onControlla?: () => void
}) {
  const t = testi.impostazioni
  return (
    <Pannello id="generali" scelta={scheda}>
      <Gruppo>
        {/* Per prima, e col nome in due lingue: chi non legge l'italiano la deve trovare. */}
        <Riga nome="Lingua · Language" nota={testi.lingua.spiegazione}>
          <Scelta
            label="Lingua · Language"
            value={form.lingua}
            onChange={(id) => set('lingua', id as SceltaLingua)}
            voci={[['auto', testi.lingua.automatica], ...LINGUE.map((lingua): [string, string] => [lingua, TESTI[lingua].nome])]}
          />
        </Riga>
        {sulMac && (
          <Levetta
            nome={t.avvio.nome}
            nota={t.avvio.nota}
            checked={Boolean(form.apriAllAvvio)}
            onChange={(acceso) => set('apriAllAvvio', acceso)}
          />
        )}
        <Levetta
          nome={t.ragiona.nome}
          nota={t.ragiona.nota}
          checked={form.think}
          onChange={(acceso) => set('think', acceso)}
        />
      </Gruppo>
      <Gruppo>
        <Levetta
          nome={t.digest.nome}
          nota={t.digest.nota}
          disabled={digestChiuso}
          checked={Boolean(form.digestOra)}
          onChange={(acceso) => set('digestOra', acceso ? '07:30' : '')}
        />
        {form.digestOra && (
          <Riga nome={t.digest.aCheOra}>
            <input
              type="time"
              value={form.digestOra}
              disabled={digestChiuso}
              aria-label={t.digest.ora}
              onChange={(event) => event.target.value && set('digestOra', event.target.value)}
              className="field w-32"
            />
          </Riga>
        )}
        {digestChiuso && (
          <p className="px-4 py-3 text-xs leading-5 text-amber-100/80">{t.digest.chiuso}</p>
        )}
      </Gruppo>
      {onControlla && (
        <Gruppo>
          <button type="button" onClick={onControlla} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-white/5">
            <span>
              {t.controlla.nome}
              <span className="block text-xs leading-5 text-white/45">{t.controlla.nota}</span>
            </span>
            <ChevronRight size={16} className="shrink-0 text-white/45" aria-hidden="true" />
          </button>
        </Gruppo>
      )}
    </Pannello>
  )
}

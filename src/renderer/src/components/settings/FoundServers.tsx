import { useEffect, useState } from 'react'
import { modelAfterSwitch, type FoundServer } from '../../../../shared/localServers'
import { useLanguage } from '../../language'
import { useSettingsForm } from './settingsState'

/**
 * Offers LM Studio or Jan when they are already running on this computer: one tap fills in the address
 * and, if the current model is not theirs, picks their first one. Shows nothing if none answers.
 * ! Computer only: the search is a window call and does not exist on the phone page.
 *
 * @returns the buttons, or nothing
 */
export function FoundServers() {
  const { form, set } = useSettingsForm()
  const t = useLanguage().testi.impostazioni.server
  const [found, setFound] = useState<FoundServer[]>([])

  useEffect(() => {
    let alive = true
    void window.lume.preparazione?.trovaServer().then((servers) => {
      if (alive) setFound(servers)
    })
    return () => {
      alive = false
    }
  }, [])

  if (found.length === 0) return null
  return (
    <div className="px-4 py-3">
      <span className="block">{t.trovati}</span>
      <div className="mt-2 flex flex-wrap gap-2">
        {found.map((server) => (
          <button
            key={server.url}
            type="button"
            disabled={form.openaiBaseUrl === server.url}
            className="min-h-9 py-1 text-sm rounded-xl border border-white/20 px-3 hover:bg-white/10 disabled:opacity-50"
            onClick={() => {
              set('openaiBaseUrl', server.url)
              set('defaultModel', modelAfterSwitch(form.defaultModel, server.models))
            }}
          >
            {t.usa(server.name, server.models.length)}
          </button>
        ))}
      </div>
    </div>
  )
}

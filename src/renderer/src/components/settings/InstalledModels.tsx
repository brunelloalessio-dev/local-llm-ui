import { useCallback, useEffect, useState } from 'react'
import { isInstalled } from '../../../../shared/recommendedModel'
import { formatSize } from '../../../../shared/modelSize'
import type { ModelList } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { useSettingsForm } from './settingsState'

/**
 * The models on this computer's disk, with their size, and a way to delete them. Asks "Delete? Yes / No"
 * on the row itself. The model for new chats cannot be deleted. Shows nothing if the models are not on
 * this disk (an OpenAI-format server, Ollama on another computer) or if there are none.
 * ! Computer only: deleting is a window call and does not exist on the phone page.
 *
 * @returns the group of rows, or nothing
 */
export function InstalledModels() {
  const { form, set } = useSettingsForm()
  const { lingua, testi } = useLanguage()
  const decimale = lingua === 'it' ? ',' : '.'
  const t = testi.impostazioni.modelli
  const [list, setList] = useState<ModelList | null>(null)
  const [asking, setAsking] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(() => {
    void window.lume.preparazione
      ?.modelli()
      .then(setList)
      .catch(() => undefined)
  }, [])
  useEffect(load, [load])

  if (!list || !list.locale || list.modelli.length === 0) return null
  const total = list.modelli.reduce((sum, model) => sum + model.byte, 0)

  /** Deletes the model being asked about, then reads the list again. */
  const remove = (name: string) => {
    setAsking('')
    setError('')
    window.lume
      .preparazione!.eliminaModello(name)
      .then(load)
      .catch((reason: unknown) =>
        setError(reason instanceof Error ? reason.message.replace(/^.*Error: /, '') : t.nonEliminato)
      )
  }

  return (
    <div className="px-4 py-3">
      <span className="block">{t.titolo}</span>
      <p className="mt-1 text-xs leading-5 text-white/45">
        {t.spazio(formatSize(total, decimale), list.liberoByte === null ? null : formatSize(list.liberoByte, decimale))}
      </p>
      <ul className="mt-2 divide-y divide-white/10">
        {list.modelli.map((model) => {
          // In use in the form (not yet saved) or already saved: either way it must stay.
          const inUse = model.inUso || isInstalled([model.nome], form.defaultModel)
          return (
            <li key={model.nome} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
              <span className="min-w-0 flex-1 break-all">{model.nome}</span>
              <span className="text-xs text-white/55">
                {model.nuvola ? t.nuvola : formatSize(model.byte, decimale)}
              </span>
              {inUse ? (
                <span className="text-xs text-white/55">{t.inUso}</span>
              ) : asking === model.nome ? (
                <span className="flex items-center gap-2 text-xs">
                  {t.eliminare}
                  <button
                    type="button"
                    className="rounded-lg px-2 py-1 text-red-300 hover:bg-white/10"
                    onClick={() => remove(model.nome)}
                  >
                    {t.si}
                  </button>
                  <button
                    type="button"
                    className="rounded-lg px-2 py-1 hover:bg-white/10"
                    onClick={() => setAsking('')}
                  >
                    {t.no}
                  </button>
                </span>
              ) : (
                <span className="flex gap-1 text-xs">
                  {!model.nuvola && (
                    <button
                      type="button"
                      className="rounded-lg px-2 py-1 hover:bg-white/10"
                      onClick={() => set('defaultModel', model.nome)}
                    >
                      {t.usa}
                    </button>
                  )}
                  <button
                    type="button"
                    className="rounded-lg px-2 py-1 hover:bg-white/10"
                    onClick={() => setAsking(model.nome)}
                  >
                    {t.elimina}
                  </button>
                </span>
              )}
            </li>
          )
        })}
      </ul>
      {error && <p className="mt-1 text-xs text-red-300">{error}</p>}
    </div>
  )
}

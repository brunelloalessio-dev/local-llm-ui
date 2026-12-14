import { useCallback, useEffect, useState } from 'react'
import { formatSize } from '../../../../shared/modelSize'
import type { ModelList } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { InstalledModelRow } from './InstalledModelRow'
import { ModelAskContext } from './modelAsk'

/**
 * The models on this computer's disk, with their size. Shows nothing if the models are not on
 * this disk (an OpenAI-format server, Ollama on another computer) or if there are none.
 * ! Computer only: deleting is a window call and does not exist on the phone page.
 *
 * @returns the group of rows, or nothing
 */
export function InstalledModels() {
  const { lingua, testi } = useLanguage()
  const decimal = lingua === 'it' ? ',' : '.'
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

  if (!list || !list.locale || list.modelli.length === 0) return null
  const total = list.modelli.reduce((sum, model) => sum + model.byte, 0)

  return (
    <ModelAskContext.Provider value={{ asking, setAsking, remove }}>
      <div className="px-4 py-3">
        <span className="block">{t.titolo}</span>
        <p className="mt-1 text-xs leading-5 text-white/70">
          {t.spazio(formatSize(total, decimal), list.liberoByte === null ? null : formatSize(list.liberoByte, decimal))}
        </p>
        <ul className="mt-2 divide-y divide-white/10">
          {list.modelli.map((model) => (
            <InstalledModelRow key={model.nome} model={model} memory={list.memoriaByte} />
          ))}
        </ul>
        {error && <p className="mt-1 text-xs text-red-300">{error}</p>}
      </div>
    </ModelAskContext.Provider>
  )
}

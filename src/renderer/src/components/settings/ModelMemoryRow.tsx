import { useEffect, useState } from 'react'
import { memoryUse, totalLabel } from '../../../../shared/modelFallback'
import { formatSize } from '../../../../shared/modelSize'
import { isEmbeddingModel } from '../../../../shared/semantic'
import type { OllamaStatus } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { SettingsGroup } from './SettingsGroup'

/**
 * The first row of the Model tab: whether Ollama answers, which models are in memory and how much of
 * the computer's memory they take, with a button that frees it. Nothing for a server in OpenAI format,
 * which keeps its own memory. Reads the status by itself: no props.
 *
 * @returns the row, or nothing
 */
export function ModelMemoryRow() {
  const { testi, lingua } = useLanguage()
  const t = testi.impostazioni.stato
  const [status, setStatus] = useState<OllamaStatus | null>(null)
  const [freeing, setFreeing] = useState(false)
  useEffect(() => {
    void window.lume.ollamaStatus().then(setStatus)
  }, [])
  if (!status || status.gestisceMemoria === false) return null
  const decimal = lingua === 'it' ? ',' : '.'
  const use = memoryUse(status)
  // The API names a model twice (name and model): one each, and never the small search model.
  const loaded = [...new Set(status.loaded)].filter((name) => !isEmbeddingModel(name))

  /** Frees every model in memory, then reads the status again. */
  async function free() {
    setFreeing(true)
    try {
      for (const name of loaded) await window.lume.unloadModel(name)
    } finally {
      setStatus(await window.lume.ollamaStatus())
      setFreeing(false)
    }
  }

  return (
    <SettingsGroup title={testi.impostazioni.titoli.memoriaModello}>
      <div className="flex items-center justify-between gap-4 px-4 py-3" role="status">
        <div className="min-w-0">
          <span className="flex items-center gap-2">
            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${status.online ? 'bg-emerald-400' : 'bg-red-400'}`} />
            {status.online ? t.risponde : t.nonRisponde}
          </span>
          {use && (
            <p className="text-xs leading-5 text-white/70">
              {loaded.length
                ? t.inMemoria(loaded.join(', '), formatSize(use.used, decimal), totalLabel(use.total, decimal))
                : t.nessuno(totalLabel(use.total, decimal))}
            </p>
          )}
        </div>
        {loaded.length > 0 && (
          <button type="button" onClick={() => void free()} disabled={freeing} className="btn btn-outline shrink-0">
            {freeing ? t.libero : t.libera}
          </button>
        )}
      </div>
    </SettingsGroup>
  )
}

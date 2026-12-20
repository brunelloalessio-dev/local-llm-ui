import { useState } from 'react'
import { catalogFor, validModelName } from '../../../../shared/modelCatalog'
import { estimatedBytes, formatSize, modelFit } from '../../../../shared/modelSize'
import { useLanguage } from '../../language'
import { useChatChoices } from '../chat/conversation'
import { CloseSheetContext } from '../common/closeSheet'
import { Sheet } from '../common/Sheet'
import { ModelDownloadProgress } from './ModelDownloadProgress'
import { ModelDownloadRow } from './ModelDownloadRow'
import { ModelHubRow } from './ModelHubRow'
import { useHubSearch } from './useHubSearch'
import { useModelDownload } from './useModelDownload'

/**
 * «Download a model», opened from the model menu: the models suggested for Fioca that are not on this
 * computer yet, the one right for its memory first, and a field for any other Ollama model. A click
 * downloads it here, with its progress; the model of new chats does not change.
 *
 * ! Window only: downloading goes through the setup's IPC, never through `operations.ts`.
 *
 * @param props.onClose closes the sheet
 * @returns the sheet
 */
export function ModelDownloadSheet({ onClose }: { onClose: () => void }) {
  const { lingua, testi } = useLanguage()
  const words = testi.modelDownload
  const { onModel } = useChatChoices()
  const sheet = useModelDownload()
  const [other, setOther] = useState('')
  const [problem, setProblem] = useState('')
  const [hubQuery, setHubQuery] = useState('')
  const hub = useHubSearch(hubQuery)
  const searching = hub.state !== 'idle' && hub.state !== 'offline'
  // Only a download started here shows its progress: an older one of the first start stays out.
  const [started, setStarted] = useState('')
  const suggested = sheet.state?.consigliato.nome ?? ''
  const memory = sheet.models?.memoriaByte
  const list = sheet.state
    ? catalogFor(suggested, sheet.state.status.models, sheet.state.appleSilicon === true, memory)
    : []
  const free = sheet.models?.liberoByte
  const guess = estimatedBytes(other)
  const sizes = testi.impostazioni.modelli
  const guessFit = guess ? modelFit(guess, memory) : null
  const guessWord =
    guessFit === 'fits'
      ? sizes.entra
      : guessFit === 'tight'
        ? sizes.alLimite
        : guessFit === 'tooBig'
          ? sizes.troppoGrande
          : ''
  const shown = sheet.download && sheet.download.nome === started ? sheet.download : null

  /** Starts a download, unless another one is running. */
  function begin(name: string) {
    if (sheet.running && sheet.download) return setProblem(words.busy(sheet.download.nome))
    setProblem('')
    setStarted(name)
    sheet
      .start(name)
      // The computer starts one download at a time: another one may have begun in the meantime.
      .then((running) => running && running !== name && setProblem(words.busy(running)))
      .catch((error: unknown) => setProblem(error instanceof Error ? error.message : String(error)))
  }

  return (
    <CloseSheetContext.Provider value={onClose}>
      <Sheet title={words.title} subtitle={words.subtitle}>
        <div className="space-y-4">
          {shown && (
            <ModelDownloadProgress
              download={shown}
              onStop={() => void sheet.stop()}
              onUse={() => {
                onModel(shown.nome)
                onClose()
              }}
            />
          )}
          {window.lume.preparazione?.cercaModelli && (
            <div className="space-y-1">
              <label className="block text-sm text-white" htmlFor="cerca-hub">
                {words.hubLabel}
              </label>
              <input
                id="cerca-hub"
                value={hubQuery}
                onChange={(event) => setHubQuery(event.target.value)}
                placeholder={words.hubPlaceholder}
                className="field w-full"
              />
              <p className="text-xs text-white/70">{words.hubNote}</p>
              {hub.state === 'offline' && <p className="text-xs text-red-300">{words.hubOffline}</p>}
            </div>
          )}
          {searching && (
            <ul className="space-y-2">
              {hub.state === 'busy' && <li className="text-xs text-white/70">{words.hubBusy}</li>}
              {hub.state === 'done' && hub.results.length === 0 && (
                <li className="text-xs text-white/70">{words.hubNone}</li>
              )}
              {hub.state === 'done' &&
                hub.results.map((model) => (
                  <ModelHubRow
                    key={model.name}
                    model={model}
                    memory={memory}
                    onDownload={sheet.running ? null : () => begin(model.name)}
                  />
                ))}
            </ul>
          )}
          {!searching && list.length === 0 && sheet.state && <p className="text-sm text-white/70">{words.allThere}</p>}
          {!searching && list.length > 0 && (
            <div className="space-y-2">
              {list[0].name === suggested && <p className="text-xs text-white/70">{words.suggested}</p>}
              <ul className="space-y-2">
                {list.map((model) => (
                  <ModelDownloadRow
                    key={model.name}
                    model={model}
                    fit={modelFit(model.bytes, memory)}
                    onDownload={sheet.running ? null : () => begin(model.name)}
                  />
                ))}
              </ul>
            </div>
          )}
          {typeof free === 'number' && (
            <p className="text-xs text-white/70">{words.free(formatSize(free, lingua === 'it' ? ',' : '.'))}</p>
          )}
          <form
            className="space-y-2"
            onSubmit={(event) => {
              event.preventDefault()
              const name = other.trim()
              if (!validModelName(name)) return setProblem(words.badName)
              begin(name)
            }}
          >
            <label className="block text-sm text-white" htmlFor="altro-modello">
              {words.otherLabel}
            </label>
            <div className="flex gap-2">
              <input
                id="altro-modello"
                value={other}
                onChange={(event) => setOther(event.target.value)}
                placeholder={words.otherPlaceholder}
                className="field min-w-0 flex-1"
              />
              <button type="submit" disabled={sheet.running || !other.trim()} className="btn btn-outline">
                {words.download}
              </button>
            </div>
          </form>
          {guess && (
            <p className="text-xs text-white/70">
              {words.estimate(formatSize(guess, lingua === 'it' ? ',' : '.'), guessWord)}
            </p>
          )}
          {problem && <p className="text-xs text-red-300">{problem}</p>}
        </div>
      </Sheet>
    </CloseSheetContext.Provider>
  )
}

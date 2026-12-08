import { ListChecks, Settings } from 'lucide-react'
import { FIRST_TRIES } from '../../../../shared/firstTries'
import type { OllamaStatus } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { InstallButton } from '../phone/InstallButton'

/**
 * The bottom of the sidebar: model status, first steps and settings.
 *
 * @param props.status state of the model server, null while checking
 * @param props.model model in use
 * @param props.streamingConversationId chat that is being answered, if any
 * @param props.onUnload frees the memory used by the model
 * @param props.unloading true while freeing it
 * @param props.onOpenSettings opens Settings
 * @param props.triesDone how many first steps are done
 * @param props.onFirstTries opens the first steps
 * @returns the footer
 */
export function SidebarFooter({
  status,
  model,
  streamingConversationId,
  onUnload,
  unloading,
  onOpenSettings,
  triesDone,
  onFirstTries
}: {
  status: OllamaStatus | null
  model: string
  streamingConversationId: string | null
  onUnload: () => void
  unloading: boolean
  onOpenSettings: () => void
  triesDone: number
  onFirstTries: () => void
}) {
  const labels = useLanguage().testi.barra
  const online = status?.online === true
  // Servers in OpenAI format manage their own memory: nothing to show or free for them.
  const managesMemory = status?.gestisceMemoria !== false
  const loaded =
    online &&
    (!managesMemory ||
      status.loaded.some((name) => name === model || name.startsWith(`${model}`) || model.startsWith(name)))
  const statusText = !status
    ? labels.controllo
    : !online
      ? managesMemory
        ? labels.ollamaSpento
        : labels.serverSpento
      : !managesMemory
        ? labels.serverAcceso
        : loaded
          ? labels.ollamaAcceso
          : labels.nonCaricato

  return (
    <div className="space-y-1 border-t border-white/[0.06] p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:p-2">
      <div className="flex items-center gap-2 px-2 py-1 text-xs text-white/65" role="status">
        <span
          className={`h-1.5 w-1.5 rounded-full ${!status || !online ? 'bg-red-400' : loaded ? 'bg-emerald-400' : 'bg-amber-300'}`}
        />
        <span className="truncate">{statusText}</span>
      </div>
      {online && managesMemory && !loaded && model && (
        <p className="px-2 text-[11px] leading-4 text-amber-100/80">{labels.nonInMemoria(model)}</p>
      )}
      {online && !managesMemory && <p className="px-2 text-[11px] leading-4 text-white/45">{labels.memoriaAltrove}</p>}
      {online && managesMemory && loaded && (
        <button
          type="button"
          onClick={onUnload}
          disabled={unloading || streamingConversationId !== null}
          title={labels.liberaSpiegazione}
          className="w-full rounded-lg px-2 py-1.5 text-left text-xs text-white/55 hover:bg-white/10 hover:text-white disabled:opacity-40"
        >
          {unloading ? labels.libero : labels.libera}
        </button>
      )}
      {!online && status?.error && <p className="px-2 text-[11px] leading-4 text-red-200/80">{status.error}</p>}
      <button
        type="button"
        onClick={onFirstTries}
        className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm text-white/75 hover:bg-white/10"
      >
        <ListChecks size={15} strokeWidth={1.75} />
        {labels.primeProve}
        {triesDone < FIRST_TRIES.length && (
          <span className="ml-auto text-xs text-white/45">
            {triesDone}/{FIRST_TRIES.length}
          </span>
        )}
      </button>
      <button
        type="button"
        onClick={onOpenSettings}
        className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm text-white/75 hover:bg-white/10"
      >
        <Settings size={15} strokeWidth={1.75} />
        {labels.impostazioni}
      </button>
      <InstallButton className="w-full rounded-lg px-2 py-1.5 text-left text-sm text-white/75 hover:bg-white/10" />
    </div>
  )
}

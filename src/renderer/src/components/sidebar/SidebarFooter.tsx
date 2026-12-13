import { ListChecks, Settings } from 'lucide-react'
import { FIRST_TRIES } from '../../../../shared/firstTries'
import { isCloudModel } from '../../../../shared/modelLocation'
import { useLanguage } from '../../language'
import { PeerLinks } from './PeerLinks'
import { TrashButton } from './TrashButton'
import { InstallButton } from '../phone/InstallButton'
import { useChatList, useFooter } from './sidebarState'

/**
 * The bottom of the sidebar: model status, first steps and settings.
 * With no props: it reads the slices of `sidebarState`.
 *
 * @returns the footer
 */
export function SidebarFooter() {
  const { status, model, unloading, onUnload, onOpenSettings, triesDone, onFirstTries } = useFooter()
  const { answeringId } = useChatList()
  const labels = useLanguage().testi.barra
  const online = status?.online === true
  // Servers in OpenAI format manage their own memory: nothing to show or free for them.
  const serverManagesItself = status?.gestisceMemoria === false
  // An Ollama Cloud model is never loaded here: nothing to say about memory, nothing to free.
  const cloud = isCloudModel(model, status?.remoti)
  const managesMemory = !serverManagesItself && !cloud
  const loaded =
    online &&
    (!managesMemory ||
      status.loaded.some((name) => name === model || name.startsWith(`${model}`) || model.startsWith(name)))
  const statusText = !status
    ? labels.controllo
    : !online
      ? serverManagesItself
        ? labels.serverSpento
        : labels.ollamaSpento
      : serverManagesItself
        ? labels.serverAcceso
        : loaded
          ? labels.ollamaAcceso
          : labels.nonCaricato

  return (
    <div className="space-y-1 border-t border-white/[0.06] p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:p-2">
      <div className="flex items-center gap-2 px-2 py-1 text-xs text-white/70" role="status">
        <span
          className={`h-1.5 w-1.5 rounded-full ${!status || !online ? 'bg-red-400' : loaded ? 'bg-emerald-400' : 'bg-amber-300'}`}
        />
        <span className="truncate">{statusText}</span>
      </div>
      {online && managesMemory && !loaded && model && (
        <p className="px-2 text-xs leading-4 text-amber-100/80">{labels.nonInMemoria(model)}</p>
      )}
      {online && serverManagesItself && <p className="px-2 text-xs leading-4 text-white/50">{labels.memoriaAltrove}</p>}
      {online && managesMemory && loaded && (
        <button
          type="button"
          onClick={onUnload}
          disabled={unloading || answeringId !== null}
          title={labels.liberaSpiegazione}
          className="w-full rounded-lg px-2 py-1.5 text-left text-xs text-white/60 hover:bg-white/10 hover:text-white disabled:opacity-40"
        >
          {unloading ? labels.libero : labels.libera}
        </button>
      )}
      {!online && status?.error && <p className="px-2 text-xs leading-4 text-red-300">{status.error}</p>}
      <TrashButton />
      <button
        type="button"
        onClick={onFirstTries}
        className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm text-white/70 hover:bg-white/10"
      >
        <ListChecks size={15} strokeWidth={1.75} />
        {labels.primeProve}
        {triesDone < FIRST_TRIES.length && (
          <span className="ml-auto text-xs text-white/50">
            {triesDone}/{FIRST_TRIES.length}
          </span>
        )}
      </button>
      <button
        type="button"
        onClick={onOpenSettings}
        className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm text-white/70 hover:bg-white/10"
      >
        <Settings size={15} strokeWidth={1.75} />
        {labels.impostazioni}
      </button>
      <PeerLinks />
      <InstallButton className="w-full rounded-lg px-2 py-1.5 text-left text-sm text-white/70 hover:bg-white/10" />
    </div>
  )
}

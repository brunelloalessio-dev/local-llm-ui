import { useState } from 'react'
import { Settings } from 'lucide-react'
import { isCloudModel } from '../../../../shared/modelLocation'
import { useLanguage } from '../../language'
import { ModelDot } from './ModelDot'
import { PeerLinks } from './PeerLinks'
import { PhoneStatusRow } from './PhoneStatusRow'
import { TrashButton } from './TrashButton'
import { TriesRow } from './TriesRow'
import { InstallButton } from '../phone/InstallButton'
import { useChatList, useFooter } from './sidebarState'

/**
 * The bottom of the sidebar: model status, first steps and settings.
 * With no props: it reads the slices of `sidebarState`.
 *
 * @returns the footer
 */
export function SidebarFooter() {
  const { status, model, unloading, onUnload, onOpenSettings } = useFooter()
  const { answeringId } = useChatList()
  const labels = useLanguage().testi.barra
  const online = status?.online === true
  // On the phone the rest hides behind the status line.
  const [open, setOpen] = useState(false)
  // Servers in OpenAI format manage their own memory: nothing to show or free for them.
  const serverManagesItself = status?.gestisceMemoria === false
  // An Ollama Cloud model is never loaded here: nothing to say about memory, nothing to free.
  const cloud = isCloudModel(model, status?.remoti)
  const managesMemory = !serverManagesItself && !cloud
  /** Whether a name in a list of Ollama is the model, with or without its tag. */
  const isModel = (name: string) => name === model || name.startsWith(`${model}`) || model.startsWith(name)
  const loaded = online && (!managesMemory || status.loaded.some(isModel))
  // ! A model that is not installed is never loaded by an answer: saying «the first answer loads it» misleads.
  // An empty list says nothing: the listing may have failed.
  const missing = online && managesMemory && Boolean(model) && status.models.length > 0 && !status.models.some(isModel)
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
          : missing
            ? labels.nonInstallato
            : labels.nonCaricato

  return (
    <div className="space-y-1 border-t border-white/[0.06] p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:p-2">
      <PhoneStatusRow open={open} onToggle={() => setOpen((value) => !value)}>
        <ModelDot online={online} loaded={loaded} />
        <span className="truncate">{statusText}</span>
      </PhoneStatusRow>
      <div className="hidden items-center gap-2 px-2 py-1 text-xs text-white/70 md:flex" role="status">
        <ModelDot online={online} loaded={loaded} />
        <span className="truncate">{statusText}</span>
      </div>
      <div className={`space-y-1 ${open ? '' : 'max-md:hidden'}`}>
        {online && managesMemory && !loaded && model && (
          <p className="px-2 text-xs leading-4 text-amber-100/80">
            {missing ? labels.manca(model) : labels.nonInMemoria(model)}
          </p>
        )}
        {online && serverManagesItself && (
          <p className="px-2 text-xs leading-4 text-white/70">{labels.memoriaAltrove}</p>
        )}
        {online && managesMemory && loaded && (
          <button
            type="button"
            onClick={onUnload}
            disabled={unloading || answeringId !== null}
            title={labels.liberaSpiegazione}
            className="w-full rounded-lg px-2 py-1.5 text-left text-xs text-white hover:bg-white/10 disabled:opacity-40"
          >
            {unloading ? labels.libero : labels.libera}
          </button>
        )}
        <TrashButton />
        <TriesRow />
        <button
          type="button"
          onClick={onOpenSettings}
          className="hidden w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm text-white hover:bg-white/10 md:flex"
        >
          <Settings size={15} strokeWidth={1.75} />
          {labels.impostazioni}
        </button>
        <PeerLinks />
      </div>
      <InstallButton className="w-full rounded-lg px-2 py-1.5 text-left text-sm text-white hover:bg-white/10" />
    </div>
  )
}

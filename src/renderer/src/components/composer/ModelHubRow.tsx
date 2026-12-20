import type { HubModel } from '../../../../shared/huggingFace'
import { formatSize, modelFit } from '../../../../shared/modelSize'
import { useLanguage } from '../../language'

/**
 * One model found on Hugging Face: its name, a guess of its weight, whether it fits in this computer's
 * memory, and «Download».
 *
 * @param props.model the model
 * @param props.memory the memory it has to fit in, when known
 * @param props.onDownload starts its download; null while another model downloads
 * @returns the row
 */
export function ModelHubRow({
  model,
  memory,
  onDownload
}: {
  model: HubModel
  memory: number | null | undefined
  onDownload: (() => void) | null
}) {
  const { lingua, testi } = useLanguage()
  const words = testi.modelDownload
  const sizes = testi.impostazioni.modelli
  const fit = model.bytes ? modelFit(model.bytes, memory) : null
  const fitWord =
    fit === 'fits' ? sizes.entra : fit === 'tight' ? sizes.alLimite : fit === 'tooBig' ? sizes.troppoGrande : ''
  const size = model.bytes ? `~${formatSize(model.bytes, lingua === 'it' ? ',' : '.')}` : words.hubSizeUnknown
  return (
    <li className="flex items-center gap-3 rounded-xl border border-white/10 px-3 py-2">
      <div className="min-w-0 flex-1">
        <span className="block truncate font-mono text-sm">{model.name.replace('hf.co/', '')}</span>
        <span className="block text-xs text-white/70">
          {size}
          {fitWord ? ` · ${fitWord}` : ''}
        </span>
      </div>
      <button type="button" disabled={!onDownload} onClick={onDownload ?? undefined} className="btn btn-outline">
        {words.download}
      </button>
    </li>
  )
}

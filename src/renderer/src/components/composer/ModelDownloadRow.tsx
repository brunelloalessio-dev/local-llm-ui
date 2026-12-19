import type { CatalogModel } from '../../../../shared/modelCatalog'
import { formatSize, type ModelFit } from '../../../../shared/modelSize'
import { useLanguage } from '../../language'

/**
 * One model the sheet offers: its name, weight, whether it fits in this computer's memory, what it is
 * good for, and «Download».
 *
 * @param props.model the model
 * @param props.fit how it fits in the memory, or null when unknown
 * @param props.onDownload starts its download; null while another model downloads
 * @returns the row
 */
export function ModelDownloadRow({
  model,
  fit,
  onDownload
}: {
  model: CatalogModel
  fit: ModelFit | null
  onDownload: (() => void) | null
}) {
  const { lingua, testi } = useLanguage()
  const words = testi.modelDownload
  const sizes = testi.impostazioni.modelli
  const fitWord =
    fit === 'fits' ? sizes.entra : fit === 'tight' ? sizes.alLimite : fit === 'tooBig' ? sizes.troppoGrande : ''
  return (
    <li className="flex items-center gap-3 rounded-xl border border-white/10 px-3 py-2">
      <div className="min-w-0 flex-1">
        <span className="block truncate font-mono text-sm">{model.name}</span>
        <span className="block text-xs text-white/70">
          {formatSize(model.bytes, lingua === 'it' ? ',' : '.')}
          {fitWord ? ` · ${fitWord}` : ''} · {words.uses[model.use]}
          {model.mlx ? ` ${words.mlx}` : ''}
        </span>
      </div>
      <button type="button" disabled={!onDownload} onClick={onDownload ?? undefined} className="btn btn-outline">
        {words.download}
      </button>
    </li>
  )
}

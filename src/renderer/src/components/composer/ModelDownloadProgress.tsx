import type { DownloadProgress } from '../../../../shared/setupTypes'
import { useLanguage } from '../../language'

/**
 * Where a download started from the sheet stands: a bar while it runs, with «Stop»; the error if it
 * failed; once finished, «Use it in this chat».
 *
 * @param props.download the download, as the computer reports it
 * @param props.onStop stops it
 * @param props.onUse makes the model the one of the open chat and closes the sheet
 * @returns the block
 */
export function ModelDownloadProgress({
  download,
  onStop,
  onUse
}: {
  download: DownloadProgress
  onStop: () => void
  onUse: () => void
}) {
  const words = useLanguage().testi.modelDownload
  if (download.errore) return <p className="text-xs text-red-300">{download.errore}</p>
  if (download.finito)
    return (
      <div className="flex flex-wrap items-center gap-2">
        <p className="min-w-0 flex-1 text-sm text-emerald-400">{words.done(download.nome)}</p>
        <button type="button" onClick={onUse} className="btn btn-solid">
          {words.useHere}
        </button>
      </div>
    )
  const percent = download.totale > 0 ? Math.min(100, Math.floor((download.fatto / download.totale) * 100)) : 0
  return (
    <div role="status" className="space-y-2">
      <div className="flex items-center gap-2">
        <p className="min-w-0 flex-1 truncate text-sm">
          {download.totale > 0 ? words.progress(download.nome, percent) : words.starting(download.nome)}
        </p>
        <button type="button" onClick={onStop} className="btn btn-ghost">
          {words.stop}
        </button>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
        {/* The width is the only value that comes from the download itself. */}
        <div className="h-full rounded-full bg-cream" style={{ width: `${percent}%` }} />
      </div>
    </div>
  )
}

import { useState } from 'react'
import { healthText, sizeLabel, type HealthReport, type HealthSwitch } from '../../../../shared/health'
import { useLanguage } from '../../language'

/**
 * The «Health» block of the data tab: a button that shows, in rows, how Fioca is doing,
 * and copies it as text. No props.
 *
 * @returns the block
 */
export function HealthBlock() {
  const words = useLanguage().testi.health
  const [report, setReport] = useState<HealthReport | null>(null)
  const [done, setDone] = useState(false)

  /** One row: the name on the left, the value on the right. */
  const row = (name: string, value: string, key = name) => (
    <li key={key} className="flex justify-between gap-4">
      <span className="text-white/50">{name}</span>
      <span className="text-right text-white/70">{value}</span>
    </li>
  )

  return (
    <div className="px-4 py-3">
      <span className="block">{words.title}</span>
      <p className="mb-2 text-xs leading-5 text-white/50">{words.note}</p>
      <button
        type="button"
        onClick={() => {
          setDone(false)
          void window.lume.leggiSalute().then(setReport)
        }}
        className="btn btn-outline"
      >
        {words.show}
      </button>
      {report && (
        <div className="mt-3">
          <ul className="selezionabile space-y-1 text-xs leading-5">
            {row(words.version, `${report.version} · ${words.systemName(report.platform)}`)}
            {row(words.model, report.modelOnline ? words.modelOn : words.modelOff)}
            {row(words.loaded, report.modelLoaded || words.none)}
            {row(words.chats, String(report.chats))}
            {row(words.space, sizeLabel(report.dataBytes))}
            {(Object.keys(report.switches) as HealthSwitch[]).map((key) =>
              row(words.switches[key], report.switches[key] ? words.on : words.off)
            )}
            {row(
              words.lastError,
              report.lastError ? `${report.lastError.fonte} · ${report.lastError.testo}` : words.noError
            )}
          </ul>
          <button
            type="button"
            onClick={() => void navigator.clipboard.writeText(healthText(report, words)).then(() => setDone(true))}
            className="btn btn-outline mt-2"
          >
            {words.copy}
          </button>
          {done && <p className="mt-1 text-xs text-white/60">{words.copied}</p>}
        </div>
      )}
    </div>
  )
}

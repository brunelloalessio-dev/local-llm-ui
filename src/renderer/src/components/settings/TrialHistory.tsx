import { useLanguage } from '../../language'
import { readTrials } from './trialMemory'

/**
 * In «How the models are doing», the last «Try» of each model on this computer: right choices, seconds
 * per question and the day, the latest first. Nothing on a phone, which keeps no trials. No props.
 *
 * @returns the list, or nothing when no model was tried here
 */
export function TrialHistory() {
  const { lingua, testi } = useLanguage()
  const t = testi.usage
  const trials = Object.entries(readTrials()).sort(([, a], [, b]) => b.at - a.at)
  if (trials.length === 0) return null
  return (
    <div className="mt-3">
      <span className="block text-xs text-white/70">{t.trials}</span>
      <ul className="mt-1 space-y-1">
        {trials.map(([model, trial]) => (
          <li key={model} className="text-sm">
            <span className="break-all">{model}</span>
            <span className="block text-xs text-white/70">
              {t.trialLine(
                trial.right,
                trial.total,
                trial.seconds.toLocaleString(lingua),
                new Date(trial.at).toLocaleDateString(lingua, { day: 'numeric', month: 'short' })
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

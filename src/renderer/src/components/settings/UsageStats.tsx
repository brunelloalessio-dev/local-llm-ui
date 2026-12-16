import { useState } from 'react'
import { TrialHistory } from './TrialHistory'
import { FEEDBACK_REASONS } from '../../../../shared/feedback'
import type { UsageSummary } from '../../../../shared/usageStats'
import { useLanguage } from '../../language'
import { UsageDays } from './UsageDays'
import { WeekTimesLine } from './WeekTimesLine'
import { FailuresLine } from './FailuresLine'
import { useSettingsForm } from './settingsState'

/**
 * The «how the models are doing» block of the data tab: a button that shows, per model, the answers of the
 * last days, the seconds each took, the context used and the votes. Only numbers kept by the computer.
 * No props.
 *
 * @returns the block
 */
export function UsageStats() {
  const { usage: t, reliability } = useLanguage().testi
  const { form } = useSettingsForm()
  const [summary, setSummary] = useState<UsageSummary | null>(null)
  const [done, setDone] = useState('')

  /** Forgets the numbers and shows the empty summary. */
  async function reset() {
    setSummary(await window.lume.azzeraUso())
    setDone(t.resetDone)
  }

  return (
    <div className="px-4 py-3">
      <span className="block">{t.title}</span>
      <p className="mb-2 text-xs leading-5 text-white/70">{t.note}</p>
      <button type="button" onClick={() => void window.lume.leggiUso().then(setSummary)} className="btn btn-outline">
        {t.show}
      </button>
      <TrialHistory />
      {summary && (
        <div className="mt-3">
          {summary.rows.length === 0 ? (
            <p className="text-xs text-white/70">{t.empty}</p>
          ) : (
            <>
              <p className="mb-1 text-xs text-white/70">{t.period(summary.days)}</p>
              <UsageDays perDay={summary.perDay} />
              <p className="mb-2 text-xs text-white/70">
                {t.total}: {t.answers.toLowerCase()} {summary.rows.reduce((n, row) => n + row.answers, 0)}
                {summary.rows.some((row) => row.good + row.bad > 0) &&
                  ` · ${t.votes.toLowerCase()} ${t.votesOf(
                    summary.rows.reduce((n, row) => n + row.good, 0),
                    summary.rows.reduce((n, row) => n + row.bad, 0)
                  )}`}
              </p>
              <ul className="space-y-2 text-xs leading-5 text-white/70">
                {summary.rows.map((row) => (
                  <li key={row.model}>
                    <span className="block break-all text-white">{row.model}</span>
                    {row.answers > 0 && (
                      <span className="block">
                        {t.answers}: {row.answers} · {t.seconds}: {row.seconds}
                        {row.token > 0 &&
                          ` · ${t.context}: ${t.contextOf(row.token, Math.round((row.token / form.numCtx) * 100))}`}
                      </span>
                    )}
                    {row.week && <WeekTimesLine week={row.week} />}
                    {row.failures && <FailuresLine failures={row.failures} />}
                    {row.good + row.bad > 0 && (
                      <span className="block">
                        {t.votes}: {t.votesOf(row.good, row.bad)}
                      </span>
                    )}
                    {FEEDBACK_REASONS.some((reason) => row.reasons[reason]) && (
                      <span className="block">
                        {reliability.reasonsLine}:{' '}
                        {FEEDBACK_REASONS.filter((reason) => row.reasons[reason])
                          .map((reason) => `${reliability.reasons[reason]} ${row.reasons[reason]}`)
                          .join(' · ')}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-white/70">{t.votesNote}</p>
              <button type="button" onClick={() => void reset()} className="btn btn-outline mt-2">
                {t.reset}
              </button>
            </>
          )}
          {done && <p className="mt-1 text-xs text-white/70">{done}</p>}
        </div>
      )}
    </div>
  )
}

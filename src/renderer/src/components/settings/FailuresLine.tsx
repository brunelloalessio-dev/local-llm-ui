import { USE_KINDS, type Failures } from '../../../../shared/usageStats'
import { useLanguage } from '../../language'

/**
 * One line under a model in «How the models are doing»: how many of its answers ended in an error, and of
 * which kinds of request (photos, documents, long messages, the web, Coding), to see where it struggles.
 *
 * @param props.failures the errors of the model, with the count of each kind
 * @returns the line
 */
export function FailuresLine({ failures }: { failures: Failures }) {
  const t = useLanguage().testi.usage
  const kinds = USE_KINDS.filter((kind) => failures.kinds[kind]).map(
    (kind) => ` · ${t.failedKinds[kind]} ${failures.kinds[kind]}`
  )
  return (
    <span className="block">
      {t.errors}: {failures.total}
      {kinds.join('')}
    </span>
  )
}

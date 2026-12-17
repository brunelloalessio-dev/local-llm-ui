import { timeLabel } from '../../../../shared/messageDay'
import { useLanguage } from '../../language'

/**
 * The hour a message was written, small and quiet. Nothing for a message from before the hour was kept.
 *
 * @param props.at when it was sent, in milliseconds since 1970
 * @param props.className where it sits and when it shows (for example only on hover)
 * @returns the hour, or null
 */
export function MessageTime({ at, className = '' }: { at?: number; className?: string }) {
  const { lingua } = useLanguage()
  if (!at) return null
  return (
    <time dateTime={new Date(at).toISOString()} className={`text-xs text-white/70 ${className}`}>
      {timeLabel(at, lingua)}
    </time>
  )
}

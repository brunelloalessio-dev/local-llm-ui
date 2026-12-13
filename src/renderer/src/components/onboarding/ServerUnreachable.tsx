import { UnlitCandle } from './UnlitCandle'
import { useLanguage } from '../../language'

/**
 * The full screen shown when the connected computer stops answering.
 *
 * ! "Mac" in the name means the computer that acts as server, Windows too.
 *
 * @param props.retrying true while trying to reconnect
 * @param props.waiting true when a message is waiting to be sent
 * @param props.onRetry tries again now
 * @returns the screen with the unlit candle
 */
export function ServerUnreachable({
  retrying,
  waiting,
  onRetry
}: {
  retrying: boolean
  waiting?: boolean
  onRetry: () => void
}) {
  const { lingua: language, testi: all } = useLanguage()
  const labels = all.access
  return (
    <div lang={language} className="grid h-full place-items-center px-6">
      <div className="w-full max-w-md text-center">
        <div className="mx-auto mb-6 grid place-items-center">
          <UnlitCandle />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">{retrying ? labels.looking : labels.off.title}</h1>
        <p className="mt-3 text-sm leading-6 text-white/70">{waiting ? labels.messageWaits : labels.off.text}</p>
        <button
          type="button"
          onClick={onRetry}
          disabled={retrying}
          className="min-h-9 py-1 tono mt-5 rounded-full px-4 text-sm font-medium disabled:opacity-40"
        >
          {labels.retry}
        </button>
      </div>
    </div>
  )
}

import { UnlitCandle } from './UnlitCandle'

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
  return (
    <div className="grid h-full place-items-center px-6">
      <div className="w-full max-w-md text-center">
        <div className="mx-auto mb-6 grid place-items-center">
          <UnlitCandle />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {retrying ? 'Cerco il computer…' : 'Fioca non si raggiunge'}
        </h1>
        <p className="mt-3 text-sm leading-6 text-white/50">
          {waiting
            ? 'Il messaggio resta qui e parte da solo appena il computer risponde. Fioca deve essere aperta, sulla stessa Wi-Fi.'
            : 'Il computer è spento o Fioca è chiusa. Si ricollega da sola, sulla stessa Wi-Fi.'}
        </p>
        <button
          type="button"
          onClick={onRetry}
          disabled={retrying}
          className="tono mt-5 rounded-full px-4 py-2 text-sm font-medium disabled:opacity-40"
        >
          Riprova
        </button>
      </div>
    </div>
  )
}

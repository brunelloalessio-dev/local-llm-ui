import { CandelaSpenta } from './CandelaSpenta'

/**
 * The full screen shown when the connected computer stops answering.
 *
 * ! "Mac" in the name means the computer that acts as server, Windows too.
 *
 * @param props.riprovo true while trying to reconnect
 * @param props.attesa true when a message is waiting to be sent
 * @param props.onRiprova tries again now
 * @returns the screen with the unlit candle
 */
export function MacAssente({
  riprovo,
  attesa,
  onRiprova
}: {
  riprovo: boolean
  attesa?: boolean
  onRiprova: () => void
}) {
  return (
    <div className="grid h-full place-items-center px-6">
      <div className="w-full max-w-md text-center">
        <div className="mx-auto mb-6 grid place-items-center">
          <CandelaSpenta />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">{riprovo ? 'Cerco il computer…' : 'Fioca non si raggiunge'}</h1>
        <p className="mt-3 text-sm leading-6 text-white/50">
          {attesa
            ? 'Il messaggio resta qui e parte da solo appena il computer risponde. Fioca deve essere aperta, sulla stessa Wi-Fi.'
            : 'Il computer è spento o Fioca è chiusa. Si ricollega da sola, sulla stessa Wi-Fi.'}
        </p>
        <button
          type="button"
          onClick={onRiprova}
          disabled={riprovo}
          className="tono mt-5 rounded-full px-4 py-2 text-sm font-medium disabled:opacity-40"
        >
          Riprova
        </button>
      </div>
    </div>
  )
}

import { comeTenerle, fraseScadenza, quandoScade, type InScadenza } from '../../../../shared/archivio'
import { Foglio } from '../common/Foglio'

/**
 * The sheet with the titles of the chats about to be deleted, to open or pin them.
 *
 * @param props.lista chats about to be deleted, with the days left
 * @param props.fissate how many chats are already pinned: no more than two
 * @param props.onApri opens a chat
 * @param props.onFissa pins a chat
 * @param props.onClose closes the sheet
 * @returns the sheet
 */
export function ChatInScadenza({
  lista,
  fissate,
  onApri,
  onFissa,
  onClose
}: {
  lista: InScadenza[]
  fissate: number
  onApri: (id: string) => void
  onFissa: (id: string) => void
  onClose: () => void
}) {
  return (
    <Foglio
      titolo="Chat in scadenza"
      sotto={lista.length ? fraseScadenza(lista) : 'Nessuna chat sta per essere cancellata.'}
      onClose={onClose}
    >
      <ul>
        {lista.map(({ chat, giorni }) => (
          <li key={chat.id} className="flex items-center gap-3 border-b border-white/10 py-2 last:border-0">
            <button type="button" onClick={() => onApri(chat.id)} className="min-w-0 flex-1 text-left">
              <span className="block truncate text-sm text-white/90 underline decoration-white/20 underline-offset-2">{chat.title}</span>
              <span className="block text-xs text-white/50">Si cancella {quandoScade(giorni)}</span>
            </button>
            <button
              type="button"
              disabled={fissate >= 2}
              onClick={() => onFissa(chat.id)}
              aria-label={`Fissa in cima ${chat.title}`}
              className="shrink-0 rounded-full border border-white/20 px-3 py-1.5 text-xs text-white/80 hover:bg-white/10 disabled:opacity-40"
            >
              Fissa in cima
            </button>
          </li>
        ))}
      </ul>
      {lista.length > 0 && (
        // Opening it does not change its date: say so, or it looks like it has been saved.
        <p className="mt-3 text-xs leading-5 text-white/55">Aprirla non basta a tenerla. {comeTenerle(lista.length, fissate)}</p>
      )}
    </Foglio>
  )
}

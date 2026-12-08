import { comeTenerle, fraseScadenza, quandoScade, type InScadenza } from '../../../../shared/archivio'
import { Foglio } from '../common/Foglio'

// «Va bene» vale per questo dispositivo: l'altro avvisa per conto suo.
const VISTE = 'lume-scadenze-viste'

export function leggiViste(): string[] {
  try {
    const lette = JSON.parse(localStorage.getItem(VISTE) || '[]') as unknown
    return Array.isArray(lette) ? lette.map(String) : []
  } catch {
    return []
  }
}

export function segnaViste(segni: string[]): void {
  localStorage.setItem(VISTE, JSON.stringify(segni))
}

/** Il riquadro sopra la chat, qualche giorno prima di una cancellazione automatica. */
export function AvvisoScadenza({
  lista,
  fissate,
  onGuarda,
  onVaBene
}: {
  lista: InScadenza[]
  fissate: number
  onGuarda: () => void
  onVaBene: () => void
}) {
  return (
    <section aria-label="Chat che si cancellano" className="entra mx-auto w-full max-w-[760px] shrink-0 px-4 pt-2">
      <div className="rounded-2xl border border-[#e7a33a]/40 bg-[#e7a33a]/[0.08] px-4 py-3">
        <p className="text-sm font-medium text-white/90">{fraseScadenza(lista)}</p>
        <p className="mt-0.5 text-xs leading-5 text-white/65">
          Succede quando Fioca si riapre sul computer. {comeTenerle(lista.length, fissate)}
        </p>
        <div className="mt-2 flex gap-2">
          <button type="button" onClick={onGuarda} className="tono press rounded-full px-3 py-1.5 text-xs font-medium">
            Guarda quali
          </button>
          <button type="button" onClick={onVaBene} className="press rounded-full border border-white/20 px-3 py-1.5 text-xs text-white/80 hover:bg-white/10">
            Va bene
          </button>
        </div>
      </div>
    </section>
  )
}

/** I titoli, per aprirle o fissarle. */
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
        // Aprirla non cambia la sua data: va detto, o sembra di averla salvata.
        <p className="mt-3 text-xs leading-5 text-white/55">Aprirla non basta a tenerla. {comeTenerle(lista.length, fissate)}</p>
      )}
    </Foglio>
  )
}

import { comeTenerle, fraseScadenza, type InScadenza } from '../../../../shared/archivio'

/**
 * The box above the chat, a few days before an automatic deletion.
 *
 * @param props.lista chats about to be deleted
 * @param props.fissate how many chats are already pinned
 * @param props.onGuarda opens the list of those chats
 * @param props.onVaBene dismisses the notice
 * @returns the box
 */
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

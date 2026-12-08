import { Globe, Laptop } from 'lucide-react'
import { useLanguage } from '../../language'

/**
 * Always visible under the composer, on the phone too: whether the chat stays home or goes online.
 *
 * @param props.esterno name of the outside service that receives the chat, null if it stays here
 * @param props.percento how full the context is, null if unknown
 * @param props.web whether web search is on
 * @returns the small line with the icon
 */
export function DoveVa({ esterno, percento, web }: { esterno: string | null; percento: number | null; web: boolean }) {
  const { lingua, testi: tutti } = useLanguage()
  const testi = tutti.casella
  // On the phone "this computer" would sound like the phone itself.
  const resta = window.lume.kind === 'remote' ? testi.restaACasa : testi.restaQui
  const Icona = esterno ? Globe : Laptop
  return (
    <p lang={lingua} className="flex items-center justify-center gap-1.5 px-3 py-1 text-center text-[11px] leading-4 text-white/50 sm:pb-0 sm:pt-2">
      <Icona size={12} className={`shrink-0 ${esterno ? 'text-[#e7a33a]' : ''}`} aria-hidden="true" />
      <span className="min-w-0">
        <span className={esterno ? 'text-[#e7a33a]' : undefined}>{esterno ? testi.vaOnline(esterno) : resta}</span>
        {/* Searches leave even when the model is here: the phone says so only with Web on. */}
        {web && <span className="sm:hidden"> · {testi.ricercheEscono}</span>}
        <span className="hidden sm:inline">
          {percento == null ? '' : ` · ${testi.contesto(percento)}`} · {testi.comeSiScrive}
        </span>
      </span>
    </p>
  )
}

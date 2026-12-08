import { Globe, Laptop } from 'lucide-react'
import { useLingua } from '../../lingua'

/** Sotto il riquadro si vede sempre, anche sul telefono, se la chat resta in casa o va online. */
export function DoveVa({ esterno, percento, web }: { esterno: string | null; percento: number | null; web: boolean }) {
  const { lingua, testi: tutti } = useLingua()
  const testi = tutti.casella
  // Dal telefono «questo computer» sembrerebbe il telefono.
  const resta = window.lume.kind === 'remote' ? testi.restaACasa : testi.restaQui
  const Icona = esterno ? Globe : Laptop
  return (
    <p lang={lingua} className="flex items-center justify-center gap-1.5 px-3 py-1 text-center text-[11px] leading-4 text-white/50 sm:pb-0 sm:pt-2">
      <Icona size={12} className={`shrink-0 ${esterno ? 'text-[#e7a33a]' : ''}`} aria-hidden="true" />
      <span className="min-w-0">
        <span className={esterno ? 'text-[#e7a33a]' : undefined}>{esterno ? testi.vaOnline(esterno) : resta}</span>
        {/* Le ricerche escono anche quando il modello è qui: sul telefono si dice solo a Web acceso. */}
        {web && <span className="sm:hidden"> · {testi.ricercheEscono}</span>}
        <span className="hidden sm:inline">
          {percento == null ? '' : ` · ${testi.contesto(percento)}`} · {testi.comeSiScrive}
        </span>
      </span>
    </p>
  )
}

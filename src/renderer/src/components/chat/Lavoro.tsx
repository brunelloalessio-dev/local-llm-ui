import { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import type { ToolTrace } from '../../../../shared/types'
import { pagineLette, riassuntoLavoro } from '../../../../shared/siti'
import { TESTI } from '../../../../shared/lingue'
import { Attivita } from './Attivita'
import { Pensiero } from './Pensiero'
import { Trace } from './Trace'

const TESTI_LAVORO = TESTI.it.lavoro

/**
 * Sopra la risposta: mentre lavora la candela, il ragionamento che scorre e i siti che compaiono;
 * poi una riga sola, che si apre. Senza ragionamento né ricerche si ritira appena arriva il testo.
 */
export function Lavoro({
  passi,
  inCorso,
  scritto,
  activity,
  messaggio,
  pensiero,
  ragionato
}: {
  passi: ToolTrace[]
  inCorso: boolean
  scritto: boolean
  activity: string
  messaggio: string
  pensiero: string
  ragionato?: number
}) {
  const [vissuta] = useState(inCorso)
  const pagine = pagineLette(passi)
  const rimane = passi.length > 0 || Boolean(pensiero)
  const aperta = inCorso && (!scritto || rimane)
  // Una chat riletta senza niente da raccontare non occupa nemmeno lo spazio.
  if (!rimane && !inCorso && !vissuta) return null
  // «Scrivo…» arriva dal computer anche prima della prima parola.
  const pensa = !scritto && (!activity || activity === 'Scrivo…')
  const testo = pensa ? TESTI_LAVORO.pensa : activity || 'Scrivo…'
  return (
    <div className={`ritira ${aperta || rimane ? '' : 'ritirata'}`}>
      <div className="min-h-0 overflow-hidden">
        <div className="pb-3">
          {inCorso ? (
            <>
              <Attivita
                testo={testo}
                lucida={!scritto || testo !== 'Scrivo…'}
                passo={scritto ? '1.1s' : pensa ? '2.6s' : '1.7s'}
                messaggio={messaggio}
              />
              {!scritto && pensiero && <Pensiero testo={pensiero} />}
            </>
          ) : (
            rimane && (
              <details className="group entra">
                <summary className="flex cursor-pointer list-none items-center gap-2 text-sm leading-6 text-white/55 hover:text-white/80">
                  <ChevronRight size={14} className="shrink-0 transition group-open:rotate-90" aria-hidden="true" />
                  {riassuntoLavoro(passi, Boolean(pensiero), ragionato, TESTI_LAVORO)}
                </summary>
                <div className="mt-2 space-y-1.5">
                  {pensiero && (
                    <p className="selezionabile whitespace-pre-wrap rounded-xl bg-white/[0.04] px-3 py-2 text-xs leading-5 text-white/55">
                      {pensiero}
                    </p>
                  )}
                  {passi.map((passo) => (
                    <Trace key={passo.id} trace={passo} />
                  ))}
                </div>
              </details>
            )
          )}
          {pagine.length > 0 && (
            <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Pagine lette">
              {pagine.map((pagina) => (
                <li key={pagina.sito} className="spunta">
                  <button
                    type="button"
                    onClick={() => void window.lume.openExternal(pagina.url)}
                    className="rounded-full border border-white/20 px-2.5 text-xs leading-5 text-white/75 hover:bg-white/10 hover:text-white"
                  >
                    {pagina.sito}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}

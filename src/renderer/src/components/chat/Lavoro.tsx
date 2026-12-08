import { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import type { ToolTrace } from '../../../../shared/types'
import { pagineLette, riassuntoLavoro } from '../../../../shared/siti'
import { TESTI } from '../../../../shared/lingue'
import { Attivita } from './Attivita'
import { Pensiero } from './Pensiero'
import { Trace } from './Trace'

// The chat is still all in Italian: these texts will follow the language with the rest of the screen.
const TESTI_LAVORO = TESTI.it.lavoro

/**
 * Above the answer: while working, the candle, the scrolling reasoning and the sites as they appear;
 * afterwards a single line that opens. With no reasoning and no searches it folds away
 * as soon as the text arrives.
 *
 * @param props.passi tool calls made for this answer
 * @param props.inCorso true while the answer is being written
 * @param props.scritto true once some of the answer text is there
 * @param props.activity what the computer says it is doing, or empty
 * @param props.messaggio id of the answer, used to count the seconds
 * @param props.pensiero reasoning of the model, or empty
 * @param props.ragionato how long it reasoned, if known
 * @returns the block, or null when there is nothing to tell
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
  // Remembers that this block was shown while working, so it can fold with its animation
  // instead of vanishing when the answer ends.
  const [vissuta] = useState(inCorso)
  const pagine = pagineLette(passi)
  const rimane = passi.length > 0 || Boolean(pensiero)
  const aperta = inCorso && (!scritto || rimane)
  // A reopened chat with nothing to tell takes no space at all.
  if (!rimane && !inCorso && !vissuta) return null
  // ! "Scrivo…" is compared as text: the computer sends it even before the first word.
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

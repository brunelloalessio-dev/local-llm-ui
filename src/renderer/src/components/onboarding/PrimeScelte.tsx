import { useState } from 'react'
import { linguaDa, TESTI, type Testi } from '../../../../shared/lingue/index'
import type { Settings } from '../../../../shared/types'
import { Mark } from '../common/Mark'
import { chiEntra, SCELTE } from '../phone/Telefono'

type Scelta = { id: string; titolo: string; testo: string; patch: Partial<Settings> }

function domandeIn(testi: Testi): { domanda: string; scelte: Scelta[] }[] {
  const t = testi.primeScelte
  return [
    {
      domanda: t.chiPuoEntrare,
      // Qui ogni riga deve dire cosa succede: quella del link da sola dà solo un consiglio.
      scelte: SCELTE.map(({ id, patch }) => {
        const voce = testi.chiEntra[id]
        return { id, patch, titolo: voce.titolo, testo: id === 'codice' ? `${t.entraConLink} ${voce.testo}` : voce.testo }
      })
    },
    {
      domanda: t.quantoRestano,
      scelte: [
        { id: 'sempre', ...t.sempre, patch: { retentionDays: 0 } },
        { id: 'mese', ...t.mese, patch: { retentionDays: 30 } }
      ]
    }
  ]
}

/** Le due domande di chi installa da zero, una per schermata. Ogni risposta si salva con «Avanti». */
export function PrimeScelte({
  settings,
  onSettings,
  onFine
}: {
  settings: Settings
  onSettings: (patch: Partial<Settings>) => void
  onFine: () => void
}) {
  const [passo, setPasso] = useState(0)
  // Segnate in partenza le impostazioni che ci sono già.
  const [segnate, setSegnate] = useState<string[]>(() => [chiEntra(settings), settings.retentionDays ? 'mese' : 'sempre'])
  const lingua = linguaDa(settings.lingua, navigator.language)
  const testi = TESTI[lingua]
  const domande = domandeIn(testi)
  const { domanda, scelte } = domande[passo]

  function avanti() {
    const scelta = scelte.find((voce) => voce.id === segnate[passo])
    if (scelta) onSettings(scelta.patch)
    if (passo + 1 < domande.length) setPasso(passo + 1)
    else onFine()
  }

  return (
    <div lang={lingua} role="dialog" aria-modal="true" aria-labelledby="scelta-domanda" className="app-no-drag fixed inset-0 z-50 flex flex-col bg-[#0a0a0a]">
      <p className="app-drag flex h-[52px] shrink-0 items-center justify-center text-xs text-white/55">
        {testi.primeScelte.passo(passo + 1, domande.length)}
      </p>
      {/* In una finestra bassa si scorre: il tasto «Avanti» non resta fuori. */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex min-h-full w-full max-w-md flex-col items-center justify-center px-5 pb-8">
          <div className="si-accende flex flex-col items-center">
            <Mark size={44} accesa />
            {/* La cera sotto la fiamma, come nel disegno scelto. Il margine toglie il vuoto in fondo al disegno. */}
            <span aria-hidden="true" className="-mt-1.5 h-9 w-5 rounded bg-[#e9e1d2]" />
          </div>
          <div key={passo} className="entra w-full">
            <h1 id="scelta-domanda" className="mt-5 text-center text-2xl font-semibold tracking-tight">
              {domanda}
            </h1>
            <div role="radiogroup" aria-labelledby="scelta-domanda" className="mt-5 space-y-2">
              {scelte.map((scelta) => {
                const segnata = segnate[passo] === scelta.id
                return (
                  <button
                    key={scelta.id}
                    type="button"
                    role="radio"
                    aria-checked={segnata}
                    onClick={() => setSegnate((prima) => prima.map((voce, indice) => (indice === passo ? scelta.id : voce)))}
                    className={`block w-full rounded-2xl border px-4 py-3 text-left ${segnata ? 'border-[#f4efe6]/70 bg-white/[0.06]' : 'border-white/10 hover:bg-white/[0.04]'}`}
                  >
                    <span className="block text-[15px] text-white/90">{scelta.titolo}</span>
                    <span className="mt-0.5 block text-xs leading-5 text-white/55">{scelta.testo}</span>
                  </button>
                )
              })}
            </div>
          </div>
          <p className="mt-3 text-center text-xs text-white/45">{testi.primeScelte.cambiaIdea}</p>
          <button type="button" autoFocus onClick={avanti} className="tono press mt-5 rounded-full px-10 py-2.5 text-sm font-medium">
            {testi.primeScelte.avanti}
          </button>
        </div>
      </div>
    </div>
  )
}

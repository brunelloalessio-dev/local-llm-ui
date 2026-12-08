import { useState } from 'react'
import { linguaDa, TESTI, type Testi } from '../../../../shared/lingue/index'
import type { Settings } from '../../../../shared/types'
import { Mark } from '../common/Mark'
import { accessFrom, ACCESS_CHOICES } from '../phone/PhoneSetup'

/** One answer: its texts and the settings it applies. */
type Scelta = { id: string; titolo: string; testo: string; patch: Partial<Settings> }

/**
 * The two questions of the first start, with their answers, in one language.
 *
 * @param testi texts of that language
 * @returns who can get in, then how long chats are kept
 */
function domandeIn(testi: Testi): { domanda: string; scelte: Scelta[] }[] {
  const t = testi.primeScelte
  return [
    {
      domanda: t.chiPuoEntrare,
      // Here each row has to say what happens: the link one alone only gives advice.
      scelte: ACCESS_CHOICES.map(({ id, patch }) => {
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

/**
 * The two questions for someone installing from scratch, one per screen. Each answer is saved on moving on.
 *
 * ! The preselected answers come from the current settings: do not change those defaults without asking.
 *
 * @param props.settings current settings
 * @param props.onSettings saves a change to the settings
 * @param props.onFine called after the last question
 * @returns the full-screen dialog
 */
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
  // The settings already in place start out selected.
  const [segnate, setSegnate] = useState<string[]>(() => [accessFrom(settings), settings.retentionDays ? 'mese' : 'sempre'])
  const lingua = linguaDa(settings.lingua, navigator.language)
  const testi = TESTI[lingua]
  const domande = domandeIn(testi)
  const { domanda, scelte } = domande[passo]

  /** Saves the selected answer and goes to the next question, or finishes. */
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
      {/* In a short window it scrolls: the button to go on does not stay out of view. */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex min-h-full w-full max-w-md flex-col items-center justify-center px-5 pb-8">
          <div className="si-accende flex flex-col items-center">
            <Mark size={44} lit />
            {/* The wax under the flame, as in the chosen drawing. The margin removes the gap at the bottom of the drawing. */}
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

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Circle, CircleCheck } from 'lucide-react'
import { FIRST_TRIES, completedTries, type FirstTry, type FirstTryId } from '../../../../shared/firstTries'
import type { Conversation, Notebook, Settings } from '../../../../shared/types'
import { Sheet } from '../common/Sheet'
import { PhoneSetup } from '../phone/PhoneSetup'

// localStorage key of the first steps already done.
const CHIAVE = 'lume-prove'
const GUIDA = 'https://github.com/brunelloalessio-dev/local-llm-ui/blob/main/docs/guida.md'

/**
 * Reads which first steps were done on this device, keeping only ids that still exist.
 *
 * @returns the ids; empty if nothing readable was saved
 */
function ricordate(): FirstTryId[] {
  try {
    const lette = JSON.parse(localStorage.getItem(CHIAVE) || '[]') as unknown
    return FIRST_TRIES.map((prova) => prova.id).filter((id) => Array.isArray(lette) && lette.includes(id))
  } catch {
    return []
  }
}

/**
 * Tracks the first steps. A step once done stays done, even when its chat expires or is deleted.
 *
 * @param conversations chats, used to detect what has been tried
 * @param quaderni notebooks, used for the same
 * @returns fatte: the ids done; collegato: call it when a phone connects
 */
export function useProve(conversations: Conversation[] | undefined, quaderni: Notebook[] | undefined) {
  const [tenute, setTenute] = useState(ricordate)
  const [viste, setViste] = useState<FirstTryId[]>([])
  const dalleChat = useMemo(() => completedTries(conversations || [], quaderni || []), [conversations, quaderni])

  useEffect(() => {
    // On the phone, opened from its icon, the phone step is done.
    if (window.lume?.kind === 'remote' && document.documentElement.classList.contains('pwa')) setViste(['telefono'])
  }, [])

  const nuove = [...dalleChat, ...viste].filter((id) => !tenute.includes(id))
  // No dependency list: it runs after each render and stops once nothing is new.
  useEffect(() => {
    if (!nuove.length) return
    const tutte = [...tenute, ...new Set(nuove)]
    localStorage.setItem(CHIAVE, JSON.stringify(tutte))
    setTenute(tutte)
  })

  const collegato = useCallback(
    () => setViste((elenco) => (elenco.includes('telefono') ? elenco : [...elenco, 'telefono'])),
    []
  )
  return { fatte: new Set<FirstTryId>([...tenute, ...nuove]), collegato }
}

/**
 * The sheet with the first things to try, and which ones are done.
 *
 * @param props.fatte ids of the steps done
 * @param props.settings current settings
 * @param props.onSettings saves a change to the settings
 * @param props.onCollegato called when a phone has connected
 * @param props.onProva starts a step by writing its request
 * @param props.onControlla reopens the checklist; only on the computer
 * @param props.onClose closes the sheet
 * @returns the sheet
 */
export function PrimeProve({
  fatte,
  settings,
  onSettings,
  onCollegato,
  onProva,
  onControlla,
  onClose
}: {
  fatte: Set<FirstTryId>
  settings: Settings
  onSettings: (patch: Partial<Settings>) => void
  onCollegato: () => void
  onProva: (prova: FirstTry) => void
  /** Only on the computer: reopens the checklist. */
  onControlla?: () => void
  onClose: () => void
}) {
  const [telefono, setTelefono] = useState(false)
  const quante = FIRST_TRIES.filter((prova) => fatte.has(prova.id)).length

  const telefonoFatto = fatte.has('telefono')

  useEffect(() => {
    if (telefonoFatto || !window.lume.remoteInfo) return
    /** Asks the computer whether another device has been seen. */
    const leggi = () => void window.lume.remoteInfo?.().then((info) => info.visto && onCollegato())
    leggi()
    const giro = window.setInterval(leggi, 3000)
    return () => window.clearInterval(giro)
  }, [telefonoFatto, onCollegato])

  return (
    <Sheet title="Prime prove" subtitle={`${quante} di ${FIRST_TRIES.length} fatte`} onClose={onClose}>
      <div className="h-1 rounded-full bg-white/10" aria-hidden="true">
        <div className="h-1 rounded-full bg-[#e7a33a] transition-[width]" style={{ width: `${(quante / FIRST_TRIES.length) * 100}%` }} />
      </div>
      <ul className="mt-2">
        {FIRST_TRIES.map((prova) => {
          const fatta = fatte.has(prova.id)
          const cellulare = prova.id === 'telefono'
          return (
            <li key={prova.id} className="border-b border-white/10 py-3 last:border-0">
              <div className="flex items-center gap-3">
                {fatta ? (
                  <CircleCheck size={20} strokeWidth={1.75} className="shrink-0 text-emerald-400" aria-label="Fatta" />
                ) : (
                  <Circle size={20} strokeWidth={1.75} className="shrink-0 text-white/35" aria-label="Da fare" />
                )}
                <div className="min-w-0 flex-1">
                  <p className={`text-sm ${fatta ? 'text-white/50' : 'text-white/90'}`}>{prova.titolo}</p>
                  {!fatta && prova.id === 'quaderno' && <p className="text-xs leading-5 text-white/45">{prova.aiuto}</p>}
                </div>
                {(!fatta || cellulare) && (
                  <button
                    type="button"
                    className="shrink-0 rounded-full border border-white/20 px-3 py-1.5 text-xs text-white/80 hover:bg-white/10"
                    onClick={() => (cellulare ? setTelefono((aperto) => !aperto) : onProva(prova))}
                  >
                    {cellulare ? (telefono ? 'Chiudi i passi' : 'Mostra i passi') : 'Prova'}
                  </button>
                )}
              </div>
              {cellulare && telefono && (
                <div className="mt-3 pl-8">
                  <PhoneSetup settings={settings} onSettings={onSettings} />
                </div>
              )}
            </li>
          )
        })}
      </ul>
      <p className="mt-3 text-xs leading-5 text-white/50">
        «Prova» scrive la richiesta nel riquadro. Il segno compare quando arriva la risposta.
      </p>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/70">
        {onControlla && (
          <button type="button" className="underline decoration-white/25 underline-offset-2" onClick={onControlla}>
            Controlla i collegamenti
          </button>
        )}
        <button type="button" className="underline decoration-white/25 underline-offset-2" onClick={() => void window.lume.openExternal(GUIDA)}>
          Guida completa
        </button>
      </div>
    </Sheet>
  )
}

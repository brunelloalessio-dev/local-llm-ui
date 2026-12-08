import type { ReadyAutomation } from '../../../../shared/automations'
import { Candelina } from './Candelina'

/**
 * One automation: the candle and, next to it, time and name.
 * Dashed and without background: ready-made, but not saved yet.
 *
 * @param props.automazione automation shown
 * @param props.sotto line under the name
 * @param props.pronta true for a ready-made one
 * @param props.soloGuardare true when the candle cannot be pressed
 * @param props.onCandela lights or puts out the candle
 * @param props.onApri opens it
 * @returns the list item
 */
export function Riga({
  automazione: { nome, ora, attiva },
  sotto,
  pronta,
  soloGuardare,
  onCandela,
  onApri
}: {
  automazione: ReadyAutomation
  sotto: string
  pronta?: boolean
  soloGuardare: boolean
  onCandela: () => void
  onApri: () => void
}) {
  return (
    <li className={`flex items-stretch rounded-2xl ${pronta ? 'border border-dashed border-white/20' : 'bg-white/[0.05]'}`}>
      <button
        type="button"
        disabled={soloGuardare}
        aria-pressed={attiva}
        aria-label={`${attiva ? 'Spegni' : 'Accendi'} «${nome}»`}
        title={soloGuardare ? undefined : attiva ? 'Spegni' : 'Accendi'}
        onClick={onCandela}
        className="press grid w-14 shrink-0 place-items-center rounded-l-2xl enabled:hover:bg-white/[0.06]"
      >
        <Candelina accesa={attiva} />
      </button>
      <button
        type="button"
        onClick={onApri}
        className={`min-w-0 flex-1 rounded-r-2xl py-2.5 pl-1 pr-3 text-left hover:bg-white/[0.06] ${attiva ? '' : 'text-white/50'}`}
      >
        <span className="block text-2xl leading-7 tabular-nums">{ora}</span>
        <span className="block truncate">{nome}</span>
        <span className="block text-xs text-white/50">{sotto}</span>
      </button>
    </li>
  )
}

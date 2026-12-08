import type { ReadyAutomation } from '../../../../shared/automations'
import { Candle } from './Candle'

/**
 * One automation: the candle and, next to it, time and name.
 * Dashed and without background: ready-made, but not saved yet.
 *
 * @param props.automation automation shown
 * @param props.caption line under the name
 * @param props.ready true for a ready-made one
 * @param props.readOnly true when the candle cannot be pressed
 * @param props.onToggle lights or puts out the candle
 * @param props.onOpen opens it
 * @returns the list item
 */
export function AutomationRow({
  automation: { nome, ora, attiva },
  caption,
  ready,
  readOnly,
  onToggle,
  onOpen
}: {
  automation: ReadyAutomation
  caption: string
  ready?: boolean
  readOnly: boolean
  onToggle: () => void
  onOpen: () => void
}) {
  return (
    <li
      className={`flex items-stretch rounded-2xl ${ready ? 'border border-dashed border-white/20' : 'bg-white/[0.05]'}`}
    >
      <button
        type="button"
        disabled={readOnly}
        aria-pressed={attiva}
        aria-label={`${attiva ? 'Spegni' : 'Accendi'} «${nome}»`}
        title={readOnly ? undefined : attiva ? 'Spegni' : 'Accendi'}
        onClick={onToggle}
        className="press grid w-14 shrink-0 place-items-center rounded-l-2xl enabled:hover:bg-white/[0.06]"
      >
        <Candle lit={attiva} />
      </button>
      <button
        type="button"
        onClick={onOpen}
        className={`min-w-0 flex-1 rounded-r-2xl py-2.5 pl-1 pr-3 text-left hover:bg-white/[0.06] ${attiva ? '' : 'text-white/50'}`}
      >
        <span className="block text-2xl leading-7 tabular-nums">{ora}</span>
        <span className="block truncate">{nome}</span>
        <span className="block text-xs text-white/50">{caption}</span>
      </button>
    </li>
  )
}

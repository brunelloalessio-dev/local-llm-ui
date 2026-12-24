import {
  heldUntil,
  lastRunLabel,
  nextRunLabel,
  readyLine,
  repeatLabel,
  shownName,
  type ReadyAutomation
} from '../../../../shared/automations'
import { useLanguage } from '../../language'
import { useNow } from '../common/useNow'
import { useAutomations } from './automationsState'
import { AutomationNextStep } from './AutomationNextStep'
import { Candle } from './Candle'
import { Hint } from '../common/Hint'

/**
 * One automation: the candle and, next to it, time and name.
 * Dashed and without background: ready-made, but not saved yet.
 *
 * @param props.automation automation shown
 * @param props.onToggle lights or puts out the candle
 * @param props.onOpen opens it
 * @returns the list item
 */
export function AutomationRow({
  automation,
  onToggle,
  onOpen
}: {
  automation: ReadyAutomation
  onToggle: () => void
  onOpen: () => void
}) {
  const { automations, readOnly, pausedUntil } = useAutomations()
  const texts = useLanguage().testi.automations
  const { ora, attiva } = automation
  const now = new Date(useNow(5_000))
  const name = shownName(automation, texts)
  const saved = automations.find((item) => item.id === automation.id)
  const ready = !saved
  const caption = !saved
    ? readyLine(automation, texts)
    : saved.unseen
      ? lastRunLabel(saved, now, texts)
      : saved.attiva && saved.waitingCharger
        ? texts.waitingCharger
        : saved.attiva
          ? saved.beforeEvent
            ? texts.beforeEventLine(saved.beforeEvent)
            : `${nextRunLabel(heldUntil([saved], pausedUntil)[0], now, texts)} · ${texts.midSentence(repeatLabel(saved.giorni, texts, saved.monthDay))}`
          : texts.off
  return (
    <li
      className={`flex items-stretch rounded-2xl ${ready ? 'border border-dashed border-white/20' : 'bg-white/[0.05]'}`}
    >
      <Hint text={readOnly ? undefined : attiva ? texts.switchOff : texts.switchOn}>
        <button
          type="button"
          disabled={readOnly}
          aria-pressed={attiva}
          aria-label={attiva ? texts.switchOffNamed(name) : texts.switchOnNamed(name)}

          onClick={onToggle}
          className="press grid w-14 shrink-0 place-items-center rounded-l-2xl enabled:hover:bg-white/[0.06]"
        >
          <Candle lit={attiva} />
        </button>
      </Hint>
      <button
        type="button"
        onClick={onOpen}
        className={`min-w-0 flex-1 rounded-r-2xl py-2.5 pl-1 pr-3 text-left hover:bg-white/[0.06] ${attiva ? '' : 'text-white/70'}`}
      >
        <span className="block text-2xl leading-7 tabular-nums">{ora}</span>
        <span className="block truncate">{name}</span>
        <span className="block text-xs text-white/70">{caption}</span>
      </button>
      {saved?.unseen && <AutomationNextStep automation={saved} />}
    </li>
  )
}

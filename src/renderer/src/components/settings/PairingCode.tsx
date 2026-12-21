import type { PairingScreen } from '../../../../shared/devices'
import { useLanguage } from '../../language'

/**
 * The code that pairs a computer: where to write it, for how long it is good, and the mark to compare.
 *
 * @param props.screen the code with its address
 * @param props.left the seconds it is still good
 * @param props.onStop switches it off
 * @returns the code
 */
export function PairingCode({
  screen,
  left,
  onStop
}: {
  screen: Extract<PairingScreen, { code: string }>
  left: number
  onStop: () => void
}) {
  const words = useLanguage().testi.devices
  const time = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`
  return (
    <div className="space-y-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-sm" role="status">
      <p className="text-xs text-white/70">{words.how}</p>
      <p>
        {words.address}: <span className="selezionabile font-mono">{screen.address}</span>
      </p>
      <p className="selezionabile text-2xl font-semibold tracking-widest tabular-nums">
        {screen.code.slice(0, 3)} {screen.code.slice(3)}
      </p>
      <p className="text-xs text-white/70" aria-live="off">
        {words.left(time)} {words.mark(screen.mark)}
      </p>
      <button type="button" className="btn btn-ghost" onClick={onStop}>
        {words.stop}
      </button>
    </div>
  )
}

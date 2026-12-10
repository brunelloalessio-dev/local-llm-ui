import { flagLook } from './flagLook'
import { Hint } from './Hint'
import { useAnswerFlags } from './useAnswerFlags'

/**
 * The switches on how to answer, one button each. Only on a wide screen: on a phone they are in
 * `AnswerFlagsMenu`. No props.
 *
 * @returns the buttons with their tooltips
 */
export function AnswerFlags() {
  const { flags, busy } = useAnswerFlags()
  return (
    <div className="hidden md:contents">
      {flags.map(({ id, texts, Icon, on, set }) => (
        <Hint key={id} text={texts.aiuto}>
          <button {...flagLook(on)} aria-label={texts.nome} disabled={busy} onClick={() => set(!on)}>
            <Icon size={16} strokeWidth={1.75} />
            <span>{texts.corto}</span>
          </button>
        </Hint>
      ))}
    </div>
  )
}

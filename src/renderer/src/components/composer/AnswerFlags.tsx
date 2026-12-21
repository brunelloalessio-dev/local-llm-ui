import { flagLook } from './flagLook'
import { Hint } from '../common/Hint'
import { useAnswerFlags } from './useAnswerFlags'

/**
 * The switches on how to answer, one button each: icon and name on a computer (in one grouped pill
 * on the right), icon alone on a phone and where the box is narrow, as with two chats side by side
 * (`composer-word` in components.css). The tooltip says the name too. No props.
 *
 * @returns the buttons with their tooltips
 */
export function AnswerFlags() {
  const { flags, busy } = useAnswerFlags()
  return (
    <div className="flex gap-0.5 md:ml-auto md:rounded-full md:bg-white/[0.05]">
      {flags.map(({ id, texts, Icon, on, set }) => (
        <Hint key={id} text={`${texts.nome}. ${texts.aiuto}`}>
          <button {...flagLook(on)} aria-label={texts.nome} disabled={busy} onClick={() => set(!on)}>
            {/* A dot as well as the fill, so on and off read at a glance in both themes. */}
            {on && <span className="hidden size-1.5 shrink-0 rounded-full bg-accent md:block" aria-hidden="true" />}
            <Icon size={16} strokeWidth={1.75} />
            <span className="composer-word hidden md:inline">{texts.corto}</span>
          </button>
        </Hint>
      ))}
    </div>
  )
}

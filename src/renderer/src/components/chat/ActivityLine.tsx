import type { CSSProperties } from 'react'
import { Mark } from '../common/Mark'
import { ElapsedSeconds } from './ElapsedSeconds'
import { useLanguage } from '../../language'

// How fast the flame moves in each phase of an answer. While the model loads it is also faint.
const FLAME_PACE = { loading: '2.6s', thinking: '2.6s', working: '1.7s', writing: '1.1s' }

/**
 * The line with the candle: what the model is doing right now.
 *
 * @param props.text what it is doing, in a few words
 * @param props.phase where the answer is: it sets the rhythm of the flame; none for other work
 * @param props.messageId id of the message being answered; with it the elapsed seconds appear
 * @returns the status line
 * @example <ActivityLine text="Scrivo…" phase="writing" />
 */
export function ActivityLine({
  text,
  phase,
  messageId
}: {
  text: string
  phase?: keyof typeof FLAME_PACE
  messageId?: string
}) {
  const pace = phase && FLAME_PACE[phase]
  const labels = useLanguage().testi.chat
  // A shine runs across the text, except while the words are already arriving below.
  const shine = phase !== 'writing' || text !== labels.writing
  return (
    <div
      className="flex items-center gap-2.5 text-sm leading-6 text-white/70"
      style={pace ? ({ '--passo': pace } as CSSProperties) : undefined}
    >
      <span className={`candela-attesa shrink-0 ${phase === 'loading' ? 'candela-fioca' : ''}`}>
        <Mark size={26} lit />
      </span>
      {/* The key makes the text fade in again every time it changes. */}
      <span key={text} className="entra min-w-0" role="status">
        <span className={shine ? 'testo-lucido' : undefined}>{text}</span>
      </span>
      {messageId && <ElapsedSeconds messageId={messageId} />}
    </div>
  )
}

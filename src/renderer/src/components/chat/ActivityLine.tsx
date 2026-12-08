import type { CSSProperties } from 'react'
import { Mark } from '../common/Mark'
import { ElapsedSeconds } from './ElapsedSeconds'

/**
 * The line with the candle: what the model is doing right now.
 *
 * @param props.text what it is doing, in a few words
 * @param props.shine whether a shine runs across the text
 * @param props.pace rhythm of the flame, a CSS duration
 * @param props.messageId id of the message being answered; with it the elapsed seconds appear
 * @returns the status line
 * @example <ActivityLine text="Scrivo…" pace="1.1s" />
 */
export function ActivityLine({ text, shine = true, pace, messageId }: { text: string; shine?: boolean; pace?: string; messageId?: string }) {
  return (
    <div className="flex items-center gap-2.5 text-sm leading-6 text-white/55" style={pace ? ({ '--passo': pace } as CSSProperties) : undefined}>
      <span className="candela-attesa shrink-0">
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

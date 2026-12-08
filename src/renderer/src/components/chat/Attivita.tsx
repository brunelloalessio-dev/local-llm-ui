import type { CSSProperties } from 'react'
import { Mark } from '../common/Mark'
import { Secondi } from './Secondi'

/**
 * The line with the candle: what the model is doing right now.
 *
 * @param props.testo what it is doing, in a few words
 * @param props.lucida whether a shine runs across the text
 * @param props.passo rhythm of the flame, a CSS duration
 * @param props.messaggio id of the message being answered; with it the elapsed seconds appear
 * @returns the status line
 * @example <Attivita testo="Scrivo…" passo="1.1s" />
 */
export function Attivita({ testo, lucida = true, passo, messaggio }: { testo: string; lucida?: boolean; passo?: string; messaggio?: string }) {
  return (
    <div className="flex items-center gap-2.5 text-sm leading-6 text-white/55" style={passo ? ({ '--passo': passo } as CSSProperties) : undefined}>
      <span className="candela-attesa shrink-0">
        <Mark size={26} accesa />
      </span>
      {/* The key makes the text fade in again every time it changes. */}
      <span key={testo} className="entra min-w-0" role="status">
        <span className={lucida ? 'testo-lucido' : undefined}>{testo}</span>
      </span>
      {messaggio && <Secondi messaggio={messaggio} />}
    </div>
  )
}

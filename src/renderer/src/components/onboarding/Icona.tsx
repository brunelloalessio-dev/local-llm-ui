import { Circle, CircleAlert, CircleCheck, LoaderCircle } from 'lucide-react'

export type Segno = 'ok' | 'manca' | 'attesa' | 'lavoro'

export function Icona({ segno }: { segno: Segno }) {
  const comune = { size: 20, strokeWidth: 1.75, className: 'mt-0.5 shrink-0' }
  if (segno === 'ok') return <CircleCheck {...comune} className={`${comune.className} text-emerald-400`} aria-label="A posto" />
  if (segno === 'manca') return <CircleAlert {...comune} className={`${comune.className} text-[#e7a33a]`} aria-label="Da sistemare" />
  if (segno === 'lavoro') return <LoaderCircle {...comune} className={`${comune.className} animate-spin text-white/70`} aria-label="In corso" />
  return <Circle {...comune} className={`${comune.className} text-white/35`} aria-label="Non ancora fatto" />
}

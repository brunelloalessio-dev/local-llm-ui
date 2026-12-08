import type { CSSProperties } from 'react'
import { Mark } from '../common/Mark'
import { Secondi } from './Secondi'

/** La riga con la candela: cosa sta facendo adesso il modello. `passo` è il ritmo della fiamma. */
export function Attivita({ testo, lucida = true, passo, messaggio }: { testo: string; lucida?: boolean; passo?: string; messaggio?: string }) {
  return (
    <div className="flex items-center gap-2.5 text-sm leading-6 text-white/55" style={passo ? ({ '--passo': passo } as CSSProperties) : undefined}>
      <span className="candela-attesa shrink-0">
        <Mark size={26} accesa />
      </span>
      {/* La chiave fa rientrare il testo con una dissolvenza ogni volta che cambia. */}
      <span key={testo} className="entra min-w-0" role="status">
        <span className={lucida ? 'testo-lucido' : undefined}>{testo}</span>
      </span>
      {messaggio && <Secondi messaggio={messaggio} />}
    </div>
  )
}

import type { ReactNode } from 'react'
import type { Scheda } from './tabs'

export function Pannello({ id, scelta, children }: { id: Scheda; scelta: Scheda; children: ReactNode }) {
  // Le schede chiuse restano nella pagina: «Salva» controlla anche i loro campi.
  return (
    <section data-scheda={id} className={id === scelta ? 'space-y-3' : 'hidden'}>
      {children}
    </section>
  )
}

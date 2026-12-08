import type { ReactNode } from 'react'

/** Nome a sinistra, un controllo piccolo a destra. */
export function Riga({ nome, nota, children }: { nome: string; nota?: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3">
      <div className="min-w-0">
        <span className="block">{nome}</span>
        {nota && <p className="text-xs leading-5 text-white/45">{nota}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  )
}

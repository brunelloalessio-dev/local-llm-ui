import type { ReactNode } from 'react'

/**
 * A setting with a small control: name on the left, control on the right.
 *
 * @param props.nome name of the setting
 * @param props.nota explanation under the name
 * @param props.children the control
 * @returns the row
 */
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

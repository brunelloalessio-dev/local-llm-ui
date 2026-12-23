import type { ReactNode } from 'react'

/**
 * One of the big answers on top of a dossier.
 *
 * @param props.label what it is about
 * @param props.value the answer; `soon` puts it in amber
 * @param props.children where it comes from
 * @returns the box
 */
export function DossierTile({
  label,
  value,
  children
}: {
  label: string
  value: { text: string; soon?: boolean }
  children?: ReactNode
}) {
  return (
    <div className="min-w-0 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
      <p className="text-xs text-white/70">{label}</p>
      <p className={`mb-1.5 text-lg font-semibold leading-6 ${value.soon ? 'text-accent' : ''}`}>{value.text}</p>
      {children}
    </div>
  )
}

import type { ReactNode } from 'react'

/**
 * A part of a dossier, under its heading.
 *
 * @param props.title the heading
 * @param props.children its lines
 * @returns the section
 */
export function DossierSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title}>
      <h3 className="text-ui font-semibold">{title}</h3>
      <ul className="mt-1 divide-y divide-white/10">{children}</ul>
    </section>
  )
}

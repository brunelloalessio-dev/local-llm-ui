import type { ReactNode } from 'react'

/**
 * A titled part of a tab that draws its own box, like the copies or the encryption. It adds only
 * the title and lets the search show or hide the part as a whole.
 *
 * @param props.title short name of the part, shown above it
 * @param props.children the part itself
 * @returns the block
 */
export function SettingsBlock({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div data-block="" className="space-y-1.5">
      <h3 className="px-1 text-xs font-medium text-white/70">{title}</h3>
      {children}
    </div>
  )
}

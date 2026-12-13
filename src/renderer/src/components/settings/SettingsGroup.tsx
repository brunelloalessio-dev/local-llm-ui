import type { ReactNode } from 'react'

/**
 * A rounded box that holds related settings, divided by lines, with an optional title above it.
 * The title is also what a search in Settings can find.
 *
 * @param props.children the rows of the group
 * @param props.title short name of the group, shown above the box
 * @returns the block
 */
export function SettingsGroup({ children, title }: { children: ReactNode; title?: string }) {
  return (
    <div data-block="" className="space-y-1.5">
      {title && <h3 className="px-1 text-xs font-medium text-white/70">{title}</h3>}
      <div className="divide-y divide-white/10 overflow-hidden rounded-xl border border-white/10 bg-white/[0.03]">
        {children}
      </div>
    </div>
  )
}

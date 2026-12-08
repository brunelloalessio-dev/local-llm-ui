import type { ReactNode } from 'react'

/**
 * A rounded box that holds related settings, divided by lines.
 *
 * @param props.children the rows of the group
 * @returns the box
 */
export function SettingsGroup({ children }: { children: ReactNode }) {
  return (
    <div className="divide-y divide-white/10 overflow-hidden rounded-xl border border-white/10 bg-white/[0.03]">
      {children}
    </div>
  )
}

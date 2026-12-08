import type { ReactNode } from 'react'

export function Gruppo({ children }: { children: ReactNode }) {
  return <div className="divide-y divide-white/10 overflow-hidden rounded-xl border border-white/10 bg-white/[0.03]">{children}</div>
}

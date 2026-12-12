import { useState, type ReactNode } from 'react'
import { RevisionPanel } from './RevisionPanel'
import { RevisionPanelContext } from './revisionOpen'

/**
 * Puts the chat column and, when a revision is open, the panel beside it. It keeps which revision
 * is open for the card under the answer and for the panel.
 *
 * @param props.children the chat column
 * @returns the chat with the panel next to it
 */
export function RevisionLayout({ children }: { children: ReactNode }) {
  const [openId, setOpenId] = useState<string | null>(null)
  return (
    <RevisionPanelContext.Provider value={{ openId, setOpenId }}>
      <div className="flex min-h-0 min-w-0 flex-1">
        {children}
        <RevisionPanel />
      </div>
    </RevisionPanelContext.Provider>
  )
}

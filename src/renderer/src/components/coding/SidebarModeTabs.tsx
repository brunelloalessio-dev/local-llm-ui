import { Code2, MessagesSquare } from 'lucide-react'
import { useLanguage } from '../../language'
import { setCodingView, useCodingView } from './codingState'

/**
 * The two tabs at the top of the sidebar: the chats, or the repositories of the Coding mode.
 * No props: it reads and changes the half shown, remembered on this device.
 *
 * @returns the tabs
 */
export function SidebarModeTabs() {
  const words = useLanguage().testi.coding.sidebar
  const coding = useCodingView()
  /** Class names of a tab, selected or not. */
  const tab = (on: boolean) =>
    `press flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-base md:py-1.5 md:text-sm ${
      coding === on ? 'bg-white/10 text-white' : 'text-white'
    }`
  return (
    <div role="tablist" className="mb-2 flex gap-1 rounded-xl bg-white/[0.04] p-1">
      <button
        type="button"
        role="tab"
        aria-selected={!coding}
        onClick={() => setCodingView(false)}
        className={tab(false)}
      >
        <MessagesSquare size={15} strokeWidth={1.75} aria-hidden="true" />
        {words.chats}
      </button>
      <button type="button" role="tab" aria-selected={coding} onClick={() => setCodingView(true)} className={tab(true)}>
        <Code2 size={15} strokeWidth={1.75} aria-hidden="true" />
        {words.coding}
      </button>
    </div>
  )
}

import {
  Bell,
  Cloud,
  Command,
  Keyboard,
  Link2,
  ListChecks,
  ScanText,
  Search,
  Share,
  TextSelect,
  ThumbsUp,
  Timer,
  Zap,
  type LucideIcon
} from 'lucide-react'
import type { NewsIcon } from '../../../../shared/whatsNew'

/** The icon of each name a line of news can carry. */
const ICONS: Record<NewsIcon, LucideIcon> = {
  timer: Timer,
  keyboard: Keyboard,
  share: Share,
  shortcuts: Command,
  quick: Zap,
  link: Link2,
  bell: Bell,
  steps: ListChecks,
  services: TextSelect,
  scan: ScanText,
  thumbs: ThumbsUp,
  cloud: Cloud,
  search: Search
}

/**
 * The round mark on the timeline of the news: a small icon in a warm circle.
 *
 * @param props.icon which picture to draw
 * @returns the circle
 */
export function NewsMark({ icon }: { icon: NewsIcon }) {
  const Icon = ICONS[icon]
  return (
    <span className="novita-nodo absolute left-0 top-0 flex size-8 items-center justify-center rounded-full border border-amber-200/25 bg-accent-wash text-amber-200 shadow-[0_0_14px_rgba(231,163,58,0.22)]">
      <Icon size={15} aria-hidden="true" />
    </span>
  )
}

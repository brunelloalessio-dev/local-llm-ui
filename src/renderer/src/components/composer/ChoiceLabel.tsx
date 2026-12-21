import { ChevronDown } from 'lucide-react'

/**
 * What the closed button of a choice shows: the chosen value and the arrow.
 *
 * @param props.children text of the chosen value
 * @returns the text, cut if too long, and the arrow
 */
export function ChoiceLabel({ children }: { children: string }) {
  return (
    <>
      <span className="truncate">{children}</span>
      <ChevronDown size={12} className="composer-arrow shrink-0 text-white" />
    </>
  )
}
